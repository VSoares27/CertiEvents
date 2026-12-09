import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

// Define o tipo para o documento do Mongoose baseado na classe Event
export type EventDocument = HydratedDocument<Event>;

// Configura o schema do Mongoose ativando automaticamente os timestamps de criacao e atualizacao
@Schema({ timestamps: true })
export class Event {
  // Nome ou titulo do evento, sendo um campo obrigatorio
  @Prop({ required: true })
  name: string;

  // Descricao detalhada do evento
  @Prop()
  description?: string;

  // Data e horario programados para a realizacao do evento
  @Prop({ required: true })
  date: Date;

  // Local ou instituicao onde o evento ocorrera
  @Prop()
  location?: string;

  // Referencia ao usuario responsavel pela organizacao do evento
  @Prop({ type: Types.ObjectId, ref: 'User' })
  organizerId?: Types.ObjectId;

  // Nome do organizador do evento (exibido para participantes)
  @Prop()
  organizerName?: string;

  // Limite maximo de participantes (aplicavel para eventos presenciais)
  @Prop()
  maxParticipants?: number;

  // Range de alcance em metros para validar a participacao do usuario no evento
  @Prop()
  validationRange?: number;

  // Tempo minimo em minutos que o participante deve permanecer proximo ao organizador para solicitar certificado
  @Prop()
  requiredPresenceMinutes?: number;

  // Ultima localizacao registrada do organizador durante o evento presencial
  @Prop({ type: Object })
  organizerLocation?: {
    latitude: number;
    longitude: number;
    updatedAt: Date;
  };

  // Referencia a categoria a qual o evento pertence
  @Prop({ type: Types.ObjectId, ref: 'Category' })
  categoryId?: Types.ObjectId;

  // Referencia ao espaco ou sala onde o evento sera realizado
  @Prop({ type: Types.ObjectId, ref: 'Space' })
  spaceId?: Types.ObjectId;

  // Modalidade de realizacao do evento, podendo ser presencial ou online
  @Prop({
    enum: ['presencial', 'online'],
    default: 'presencial',
  })
  type: string;

  // Nome do arquivo da imagem de capa salva no servidor
  @Prop()
  imageUrl?: string;

  // Status atual do evento, podendo ser upcoming, ongoing ou finished
  @Prop({
    required: true,
    enum: ['upcoming', 'ongoing', 'finished'],
    default: 'upcoming',
  })
  status: string;

  // Data e horario de termino do evento (opcional)
  @Prop()
  endDate?: Date;

  // Média das avaliações dos participantes (1-5)
  @Prop({ default: 0 })
  ratingAverage: number;

  // Total de avaliações recebidas
  @Prop({ default: 0 })
  ratingCount: number;

  // Configuração opcional de estilo e modelo do certificado do evento
  @Prop({ type: Object })
  certificateConfig?: Record<string, any>;
}

// Cria e exporta o schema do Mongoose a partir da classe Event
export const EventSchema = SchemaFactory.createForClass(Event);