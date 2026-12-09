import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Event, EventDocument } from './schemas/event.schema.js';
import { Registration, RegistrationDocument } from './schemas/registration.schema.js';
import { Rating, RatingDocument } from './schemas/rating.schema.js';
import { Favorite, FavoriteDocument } from './schemas/favorite.schema.js';

@Injectable()
export class EventsService {
  constructor(
    @InjectModel(Event.name) private eventModel: Model<EventDocument>,
    @InjectModel(Registration.name) private registrationModel: Model<RegistrationDocument>,
    @InjectModel(Rating.name) private ratingModel: Model<RatingDocument>,
    @InjectModel(Favorite.name) private favoriteModel: Model<FavoriteDocument>,
  ) {}

  async findAll(): Promise<any[]> {
    const events = await this.eventModel
      .find()
      .populate('categoryId', 'name')
      .populate('spaceId', 'name')
      .sort({ date: 1 })
      .exec();

    const counts = await this.registrationModel
      .aggregate([
        { $match: { status: { $ne: 'rejected' } } },
        { $group: { _id: '$eventId', count: { $sum: 1 } } },
      ])
      .exec();

    const countMap = new Map<string, number>();
    for (const c of counts) {
      countMap.set(String(c._id), c.count);
    }

    return events.map((ev) => ({
      ...ev.toObject(),
      participantsCount: countMap.get(String(ev._id)) ?? 0,
    }));
  }

  async findOne(id: string): Promise<EventDocument | null> {
    return this.eventModel
      .findById(id)
      .populate('categoryId', 'name')
      .populate('spaceId', 'name')
      .exec();
  }

  async create(data: Partial<Event>): Promise<EventDocument> {
    const event = new this.eventModel(data);
    const saved = await event.save();
    return this.findOne(saved._id.toString()) as Promise<EventDocument>;
  }

  // Registra o usuario no evento de forma idempotente (cria se nao existir)
  async participate(eventId: string, userId: string): Promise<RegistrationDocument> {
    const [existing, event] = await Promise.all([
      this.registrationModel.findOne({ userId, eventId }).exec(),
      this.eventModel.findById(eventId).exec(),
    ]);

    if (existing) {
      if (existing.status === 'pending' && event?.type === 'online') {
        existing.status = 'approved';
        return existing.save();
      }
      return existing;
    }

    if (
      event &&
      event.type === 'presencial' &&
      typeof event.maxParticipants === 'number' &&
      event.maxParticipants > 0
    ) {
      const currentCount = await this.registrationModel
        .countDocuments({ eventId, status: { $ne: 'rejected' } })
        .exec();
      if (currentCount >= event.maxParticipants) {
        throw new BadRequestException(
          'Limite de participantes atingido para este evento presencial.',
        );
      }
    }

    const initialStatus = event?.type === 'online' ? 'approved' : 'pending';

    return this.registrationModel.create({
      userId,
      eventId,
      status: initialStatus,
      attended: false,
      certificateRequested: false,
    });
  }

  // Marca a inscricao do usuario como solicitante de certificado
  async requestCertificate(eventId: string, userId: string): Promise<RegistrationDocument> {
    const [registration, event] = await Promise.all([
      this.registrationModel.findOne({ userId, eventId }).exec(),
      this.eventModel.findById(eventId).exec(),
    ]);
    if (!registration) {
      throw new BadRequestException('Você não está inscrito neste evento.');
    }

    if (event && event.status !== 'finished' && event.date) {
      const start = new Date(event.date);
      const end = event.endDate
        ? new Date(event.endDate)
        : new Date(start.getTime() + 2 * 60 * 60 * 1000);
      if (new Date() <= end) {
        throw new BadRequestException(
          'O certificado só pode ser solicitado após o término do evento.',
        );
      }
    }

    if (
      event &&
      event.type === 'presencial' &&
      typeof event.requiredPresenceMinutes === 'number' &&
      event.requiredPresenceMinutes > 0
    ) {
      const accumulated = registration.presenceMinutesAccumulated ?? 0;
      if (accumulated < event.requiredPresenceMinutes) {
        throw new BadRequestException(
          `Tempo de presença insuficiente próximo ao organizador (${Math.floor(accumulated)}/${event.requiredPresenceMinutes} min).`,
        );
      }
    }

    registration.certificateRequested = true;
    return registration.save();
  }

  // Calcula a distancia em metros entre duas coordenadas geograficas (formula de Haversine)
  calculateDistanceMeters(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const R = 6371000;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  // Atualiza a localizacao atual do organizador para validacao de presenca do evento
  async updateOrganizerLocation(
    eventId: string,
    latitude: number,
    longitude: number,
  ) {
    if (
      typeof latitude !== 'number' ||
      typeof longitude !== 'number' ||
      Number.isNaN(latitude) ||
      Number.isNaN(longitude)
    ) {
      throw new BadRequestException('Coordenadas de localização inválidas.');
    }

    const updated = await this.eventModel
      .findByIdAndUpdate(
        eventId,
        {
          $set: {
            organizerLocation: {
              latitude,
              longitude,
              updatedAt: new Date(),
            },
          },
        },
        { returnDocument: 'after' },
      )
      .exec();

    if (!updated) {
      throw new BadRequestException('Evento não encontrado.');
    }

    return {
      eventId,
      organizerLocation: updated.organizerLocation,
    };
  }

  // Registra ping de localizacao do participante e acumula tempo dentro do raio do organizador
  async recordPresencePing(
    eventId: string,
    userId: string,
    latitude: number,
    longitude: number,
  ) {
    if (
      typeof latitude !== 'number' ||
      typeof longitude !== 'number' ||
      Number.isNaN(latitude) ||
      Number.isNaN(longitude)
    ) {
      throw new BadRequestException('Coordenadas de localização inválidas.');
    }

    const [event, registration] = await Promise.all([
      this.eventModel.findById(eventId).exec(),
      this.registrationModel.findOne({ userId, eventId }).exec(),
    ]);

    if (!event) {
      throw new BadRequestException('Evento não encontrado.');
    }
    if (!registration) {
      throw new BadRequestException('Você não está inscrito neste evento.');
    }

    if (event.type !== 'presencial') {
      return {
        status: 'online',
        inRange: true,
        distanceMeters: 0,
        rangeMeters: 0,
        presenceMinutesAccumulated: 0,
        requiredPresenceMinutes: 0,
        maxContinuousAwayMinutes: 0,
        eligibleForCertificate: true,
      };
    }

    const rangeMeters = event.validationRange ?? 100;
    const requiredMinutes = event.requiredPresenceMinutes ?? 0;

    if (!event.organizerLocation) {
      return {
        status: 'waiting_organizer',
        inRange: false,
        distanceMeters: null,
        rangeMeters,
        presenceMinutesAccumulated: registration.presenceMinutesAccumulated ?? 0,
        requiredPresenceMinutes: requiredMinutes,
        maxContinuousAwayMinutes: registration.maxContinuousAwayMinutes ?? 0,
        eligibleForCertificate:
          requiredMinutes <= 0 ||
          (registration.presenceMinutesAccumulated ?? 0) >= requiredMinutes,
      };
    }

    const distance = this.calculateDistanceMeters(
      latitude,
      longitude,
      event.organizerLocation.latitude,
      event.organizerLocation.longitude,
    );
    const distanceMeters = Math.round(distance);
    const inRange = distance <= rangeMeters;
    const now = new Date();

    let elapsedMinutes = 0;
    if (registration.lastPresencePingAt) {
      const diffMs = now.getTime() - new Date(registration.lastPresencePingAt).getTime();
      elapsedMinutes = Math.min(Math.max(diffMs / 60000, 0), 5);
    }

    if (inRange) {
      registration.presenceMinutesAccumulated =
        Math.round(((registration.presenceMinutesAccumulated ?? 0) + elapsedMinutes) * 100) /
        100;
      registration.awaySince = null;
      registration.attended = true;
    } else {
      if (!registration.awaySince) {
        registration.awaySince = now;
      }
      const awayMins =
        (now.getTime() - new Date(registration.awaySince).getTime()) / 60000;
      registration.maxContinuousAwayMinutes = Math.max(
        registration.maxContinuousAwayMinutes ?? 0,
        Math.round(awayMins * 100) / 100,
      );
    }

    registration.lastPresencePingAt = now;
    registration.lastKnownDistanceMeters = distanceMeters;
    await registration.save();

    const accumulated = registration.presenceMinutesAccumulated ?? 0;
    const eligibleForCertificate =
      requiredMinutes <= 0 || accumulated >= requiredMinutes;

    return {
      status: inRange ? 'in_range' : 'out_of_range',
      inRange,
      distanceMeters,
      rangeMeters,
      presenceMinutesAccumulated: accumulated,
      requiredPresenceMinutes: requiredMinutes,
      maxContinuousAwayMinutes: registration.maxContinuousAwayMinutes ?? 0,
      eligibleForCertificate,
    };
  }

  // Cria ou atualiza a avaliacao do usuario para o evento (upsert) e recalcula a media
  async rateEvent(eventId: string, userId: string, stars: number): Promise<RatingDocument | null> {
    const rating = await this.ratingModel
      .findOneAndUpdate(
        { userId, eventId },
        { $set: { userId, eventId, stars } },
        { upsert: true, returnDocument: 'after' },
      )
      .exec();

    // Recalcula a media e o total de avaliacoes do evento
    const allRatings = await this.ratingModel.find({ eventId }).exec();
    const count = allRatings.length;
    const average = count > 0
      ? allRatings.reduce((sum, r) => sum + r.stars, 0) / count
      : 0;

    await this.eventModel.findByIdAndUpdate(eventId, {
      ratingAverage: Math.round(average * 10) / 10,
      ratingCount: count,
    }).exec();

    return rating;
  }

  // Adiciona o evento aos favoritos do usuario de forma idempotente
  async addFavorite(eventId: string, userId: string): Promise<FavoriteDocument | null> {
    return this.favoriteModel
      .findOneAndUpdate(
        { userId, eventId },
        { $setOnInsert: { userId, eventId } },
        { upsert: true, returnDocument: 'after' },
      )
      .exec();
  }

  // Remove o evento dos favoritos do usuario
  async removeFavorite(eventId: string, userId: string): Promise<void> {
    await this.favoriteModel.deleteOne({ userId, eventId }).exec();
  }

  // Retorna todos os eventos favoritados pelo usuario
  async getFavorites(userId: string): Promise<EventDocument[]> {
    const favorites = await this.favoriteModel.find({ userId }).exec();
    const eventIds = favorites.map((f) => f.eventId);
    return this.eventModel
      .find({ _id: { $in: eventIds } })
      .populate('categoryId', 'name')
      .populate('spaceId', 'name')
      .sort({ date: 1 })
      .exec();
  }

  // Retorna os dados do evento enriquecidos com informacoes do usuario autenticado (se disponivel)
  async findOneWithUserData(
    id: string,
    userId?: string,
  ): Promise<(Omit<EventDocument, keyof Document> & {
    participantsCount: number;
    userRegistration: { status: string } | null;
    userRating: { stars: number } | null;
    isFavorited: boolean;
  }) | null> {
    const event = await this.findOne(id);
    if (!event) return null;

    const participantsCount = await this.registrationModel
      .countDocuments({ eventId: id, status: { $ne: 'rejected' } })
      .exec();

    if (userId) {
      const [reg, rating, fav] = await Promise.all([
        this.registrationModel.findOne({ userId, eventId: id }).exec(),
        this.ratingModel.findOne({ userId, eventId: id }).exec(),
        this.favoriteModel.findOne({ userId, eventId: id }).exec(),
      ]);

      if (reg && reg.status === 'pending' && event.type === 'online') {
        reg.status = 'approved';
        await reg.save();
      }

      return {
        ...event.toObject(),
        participantsCount,
        userRegistration: reg ? {
          status: reg.status,
          certificateRequested: reg.certificateRequested,
          certificateIssued: reg.certificateIssued,
          certificateDocId: reg.certificateDocId ?? null,
          presenceMinutesAccumulated: reg.presenceMinutesAccumulated ?? 0,
          lastKnownDistanceMeters: reg.lastKnownDistanceMeters ?? null,
          awaySince: reg.awaySince ?? null,
          maxContinuousAwayMinutes: reg.maxContinuousAwayMinutes ?? 0,
        } : null,
        userRating: rating ? { stars: rating.stars } : null,
        isFavorited: !!fav,
      } as any;
    }

    return {
      ...event.toObject(),
      participantsCount,
      userRegistration: null,
      userRating: null,
      isFavorited: false,
    } as any;
  }

  // Atualiza campos de um evento
  async updateEvent(id: string, data: Record<string, any>): Promise<EventDocument | null> {
    const setPayload: Record<string, any> = { ...data };
    const unsetPayload: Record<string, any> = {};

    if (setPayload.type === 'online') {
      delete setPayload.maxParticipants;
      unsetPayload.maxParticipants = '';
      delete setPayload.requiredPresenceMinutes;
      unsetPayload.requiredPresenceMinutes = '';
    } else if (
      setPayload.maxParticipants === null ||
      setPayload.maxParticipants === ''
    ) {
      delete setPayload.maxParticipants;
      unsetPayload.maxParticipants = '';
    } else if (setPayload.maxParticipants !== undefined) {
      const parsed = Math.floor(Number(setPayload.maxParticipants));
      if (!Number.isNaN(parsed) && parsed > 0) {
        setPayload.maxParticipants = parsed;
      } else {
        delete setPayload.maxParticipants;
        unsetPayload.maxParticipants = '';
      }
    }

    if (setPayload.type !== 'online') {
      if (
        setPayload.requiredPresenceMinutes === null ||
        setPayload.requiredPresenceMinutes === ''
      ) {
        delete setPayload.requiredPresenceMinutes;
        unsetPayload.requiredPresenceMinutes = '';
      } else if (setPayload.requiredPresenceMinutes !== undefined) {
        const parsed = Math.floor(Number(setPayload.requiredPresenceMinutes));
        if (!Number.isNaN(parsed) && parsed >= 0) {
          setPayload.requiredPresenceMinutes = parsed;
        } else {
          delete setPayload.requiredPresenceMinutes;
          unsetPayload.requiredPresenceMinutes = '';
        }
      }
    }

    if (setPayload.validationRange === null || setPayload.validationRange === '') {
      delete setPayload.validationRange;
      unsetPayload.validationRange = '';
    } else if (setPayload.validationRange !== undefined) {
      const parsed = Number(setPayload.validationRange);
      if (!Number.isNaN(parsed) && parsed >= 0) {
        setPayload.validationRange = parsed;
      } else {
        delete setPayload.validationRange;
        unsetPayload.validationRange = '';
      }
    }

    if (typeof setPayload.organizerName === 'string') {
      const trimmed = setPayload.organizerName.trim();
      if (trimmed) {
        setPayload.organizerName = trimmed;
      } else {
        delete setPayload.organizerName;
        unsetPayload.organizerName = '';
      }
    }

    const updateQuery: Record<string, any> = {};
    if (Object.keys(setPayload).length > 0) {
      updateQuery.$set = setPayload;
    }
    if (Object.keys(unsetPayload).length > 0) {
      updateQuery.$unset = unsetPayload;
    }

    const updated = await this.eventModel
      .findByIdAndUpdate(id, updateQuery, { returnDocument: 'after' })
      .populate('categoryId', 'name')
      .populate('spaceId', 'name')
      .exec();

    if (setPayload.type === 'online') {
      await this.registrationModel
        .updateMany({ eventId: id, status: 'pending' }, { $set: { status: 'approved' } })
        .exec();
    }

    return updated;
  }

  // Remove um evento pelo id
  async deleteEvent(id: string): Promise<void> {
    await this.eventModel.findByIdAndDelete(id).exec();
  }
}
