import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { BadRequestException } from '@nestjs/common';
import { EventsService } from './events.service.js';
import { Event } from './schemas/event.schema.js';
import { Registration } from './schemas/registration.schema.js';
import { Rating } from './schemas/rating.schema.js';
import { Favorite } from './schemas/favorite.schema.js';

// Cria um mock genérico de Model do Mongoose com os métodos mais usados
const mockModel = () => ({
  find: vi.fn().mockReturnThis(),
  findOne: vi.fn().mockReturnThis(),
  findById: vi.fn().mockReturnThis(),
  findByIdAndUpdate: vi.fn().mockReturnThis(),
  findOneAndUpdate: vi.fn().mockReturnThis(),
  deleteOne: vi.fn().mockReturnThis(),
  updateMany: vi.fn().mockReturnThis(),
  countDocuments: vi.fn().mockReturnThis(),
  aggregate: vi.fn().mockReturnThis(),
  create: vi.fn(),
  populate: vi.fn().mockReturnThis(),
  sort: vi.fn().mockReturnThis(),
  exec: vi.fn().mockResolvedValue(null),
  save: vi.fn().mockResolvedValue({}),
});

describe('EventsService', () => {
  let service: EventsService;
  let eventModel: ReturnType<typeof mockModel>;
  let registrationModel: ReturnType<typeof mockModel>;

  beforeEach(async () => {
    eventModel = mockModel();
    registrationModel = mockModel();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventsService,
        { provide: getModelToken(Event.name), useValue: eventModel },
        { provide: getModelToken(Registration.name), useValue: registrationModel },
        { provide: getModelToken(Rating.name), useFactory: mockModel },
        { provide: getModelToken(Favorite.name), useFactory: mockModel },
      ],
    }).compile();

    service = module.get<EventsService>(EventsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should reject participation when presencial event reaches maxParticipants', async () => {
    registrationModel.findOne.mockReturnValue({ exec: vi.fn().mockResolvedValue(null) });
    eventModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue({ type: 'presencial', maxParticipants: 10 }),
    });
    registrationModel.countDocuments.mockReturnValue({
      exec: vi.fn().mockResolvedValue(10),
    });

    await expect(service.participate('ev1', 'user1')).rejects.toThrow(BadRequestException);
    expect(registrationModel.create).not.toHaveBeenCalled();
  });

  it('should allow participation when presencial event has available spots', async () => {
    registrationModel.findOne.mockReturnValue({ exec: vi.fn().mockResolvedValue(null) });
    eventModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue({ type: 'presencial', maxParticipants: 10 }),
    });
    registrationModel.countDocuments.mockReturnValue({
      exec: vi.fn().mockResolvedValue(5),
    });
    registrationModel.create.mockResolvedValue({ userId: 'user1', eventId: 'ev1' });

    const result = await service.participate('ev1', 'user1');
    expect(result).toEqual({ userId: 'user1', eventId: 'ev1' });
    expect(registrationModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'pending' }),
    );
  });

  it('should auto-approve participation when event type is online', async () => {
    registrationModel.findOne.mockReturnValue({ exec: vi.fn().mockResolvedValue(null) });
    eventModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue({ type: 'online' }),
    });
    registrationModel.create.mockResolvedValue({
      userId: 'user1',
      eventId: 'ev2',
      status: 'approved',
    });

    const result = await service.participate('ev2', 'user1');
    expect(result).toEqual({ userId: 'user1', eventId: 'ev2', status: 'approved' });
    expect(registrationModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'approved' }),
    );
  });

  it('should unset maxParticipants when updating event type to online', async () => {
    eventModel.findByIdAndUpdate.mockReturnValue({
      populate: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue({ _id: 'ev1', type: 'online' }),
    });

    await service.updateEvent('ev1', {
      type: 'online',
      maxParticipants: 50,
      validationRange: 100,
      organizerName: 'Coordenação',
    });

    expect(eventModel.findByIdAndUpdate).toHaveBeenCalledWith(
      'ev1',
      {
        $set: { type: 'online', validationRange: 100, organizerName: 'Coordenação' },
        $unset: { maxParticipants: '', requiredPresenceMinutes: '' },
      },
      { returnDocument: 'after' },
    );
  });

  it('should reject certificate request before event end time', async () => {
    const futureStart = new Date(Date.now() + 60 * 60 * 1000);
    const futureEnd = new Date(Date.now() + 3 * 60 * 60 * 1000);
    registrationModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue({ userId: 'u1', eventId: 'ev1', status: 'approved' }),
    });
    eventModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue({
        status: 'upcoming',
        date: futureStart,
        endDate: futureEnd,
      }),
    });

    await expect(service.requestCertificate('ev1', 'u1')).rejects.toThrow(BadRequestException);
  });

  it('should allow certificate request after event end time', async () => {
    const pastStart = new Date(Date.now() - 4 * 60 * 60 * 1000);
    const pastEnd = new Date(Date.now() - 2 * 60 * 60 * 1000);
    const save = vi.fn().mockResolvedValue({ certificateRequested: true });
    registrationModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue({
        userId: 'u1',
        eventId: 'ev1',
        status: 'approved',
        certificateRequested: false,
        save,
      }),
    });
    eventModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue({
        status: 'upcoming',
        date: pastStart,
        endDate: pastEnd,
      }),
    });

    const result = await service.requestCertificate('ev1', 'u1');
    expect(save).toHaveBeenCalled();
    expect(result).toEqual({ certificateRequested: true });
  });

  it('should reject certificate request when presencial presence time is insufficient', async () => {
    const pastStart = new Date(Date.now() - 4 * 60 * 60 * 1000);
    const pastEnd = new Date(Date.now() - 2 * 60 * 60 * 1000);
    registrationModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue({
        userId: 'u1',
        eventId: 'ev1',
        status: 'approved',
        presenceMinutesAccumulated: 10,
      }),
    });
    eventModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue({
        type: 'presencial',
        status: 'finished',
        date: pastStart,
        endDate: pastEnd,
        requiredPresenceMinutes: 30,
      }),
    });

    await expect(service.requestCertificate('ev1', 'u1')).rejects.toThrow(BadRequestException);
  });

  it('should accumulate presence minutes when participant stays within validationRange of organizer', async () => {
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
    const save = vi.fn().mockResolvedValue({});
    const reg: any = {
      userId: 'u1',
      eventId: 'ev1',
      presenceMinutesAccumulated: 5,
      lastPresencePingAt: twoMinutesAgo,
      awaySince: null,
      maxContinuousAwayMinutes: 0,
      save,
    };
    eventModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue({
        type: 'presencial',
        validationRange: 100,
        requiredPresenceMinutes: 10,
        organizerLocation: { latitude: -7.834, longitude: -34.906, updatedAt: new Date() },
      }),
    });
    registrationModel.findOne.mockReturnValue({ exec: vi.fn().mockResolvedValue(reg) });

    const res = await service.recordPresencePing('ev1', 'u1', -7.8341, -34.9061);
    expect(res.inRange).toBe(true);
    expect(res.presenceMinutesAccumulated).toBeGreaterThan(6.5);
    expect(save).toHaveBeenCalled();
  });

  it('should not accumulate presence minutes when participant is out of range', async () => {
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
    const save = vi.fn().mockResolvedValue({});
    const reg: any = {
      userId: 'u1',
      eventId: 'ev1',
      presenceMinutesAccumulated: 5,
      lastPresencePingAt: twoMinutesAgo,
      awaySince: null,
      maxContinuousAwayMinutes: 0,
      save,
    };
    eventModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue({
        type: 'presencial',
        validationRange: 100,
        requiredPresenceMinutes: 10,
        organizerLocation: { latitude: -7.834, longitude: -34.906, updatedAt: new Date() },
      }),
    });
    registrationModel.findOne.mockReturnValue({ exec: vi.fn().mockResolvedValue(reg) });

    // ~1.1km away
    const res = await service.recordPresencePing('ev1', 'u1', -7.844, -34.906);
    expect(res.inRange).toBe(false);
    expect(res.presenceMinutesAccumulated).toBe(5);
    expect(res.eligibleForCertificate).toBe(false);
    expect(save).toHaveBeenCalled();
  });
});
