import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

// Define o tipo para o documento do Mongoose baseado na classe User
export type UserDocument = HydratedDocument<User>;

// Configura o schema do Mongoose ativando automaticamente os campos de data de criação e atualização (timestamps)
@Schema({ timestamps: true })
export class User {
  // Armazena o identificador único do usuário no AWS Cognito, sendo opcional para autenticacao local
  @Prop({ required: false, unique: true, sparse: true })
  cognitoSub?: string;

  // Armazena o hash criptografado da senha do usuario para autenticacao local
  @Prop({ required: true })
  passwordHash: string;

  // Armazena o nome completo do usuário, sendo um campo obrigatório
  @Prop({ required: true })
  fullName: string;

  // Armazena o e-mail do usuário, sendo obrigatório e único no sistema
  @Prop({ required: true, unique: true })
  email: string;

  // Define o nível de permissão/papel do usuário, aceitando apenas 'user' ou 'admin', com 'user' como padrão
  @Prop({ required: true, enum: ['user', 'admin'], default: 'user' })
  role: string;

  // Armazena a URL/caminho do avatar do usuário (opcional)
  @Prop({ required: false })
  avatarUrl?: string;

  // Indica se o usuário aceitou os termos de privacidade e uso de localização
  @Prop({ default: false })
  privacyAccepted: boolean;

  // Data e hora em que os termos de privacidade foram aceitos
  @Prop({ required: false })
  privacyAcceptedAt?: Date;
}

// Cria e exporta o schema do Mongoose a partir da classe User
export const UserSchema = SchemaFactory.createForClass(User);