import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service.js';
import { User } from './schemas/user.schema.js';

// Mock do Model de usuário com os métodos usados pelo AuthService
const mockUserModel = () => ({
  findOne: vi.fn().mockReturnThis(),
  exec: vi.fn().mockResolvedValue(null),
  save: vi.fn().mockResolvedValue({}),
});

describe('AuthService', () => {
  let service: AuthService;
  let userModelConstructor: any;

  beforeEach(async () => {
    const saveMock = vi.fn().mockResolvedValue({});
    userModelConstructor = vi.fn().mockImplementation(function (data: any) {
      return { ...data, save: saveMock };
    });
    userModelConstructor.findOne = vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue(null) });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getModelToken(User.name), useValue: userModelConstructor },
        { provide: JwtService, useValue: { signAsync: vi.fn().mockResolvedValue('token') } },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should register user with role admin when organizer is selected', async () => {
    await service.register({
      fullName: 'Maria Organizadora',
      email: 'maria@exemplo.com',
      password: 'Password@99',
      role: 'admin',
    });

    expect(userModelConstructor).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'maria@exemplo.com',
        role: 'admin',
      }),
    );
  });

  it('should default role to user when role is omitted', async () => {
    await service.register({
      fullName: 'João Participante',
      email: 'joao@exemplo.com',
      password: 'Password@99',
    });

    expect(userModelConstructor).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'joao@exemplo.com',
        role: 'user',
      }),
    );
  });
});
