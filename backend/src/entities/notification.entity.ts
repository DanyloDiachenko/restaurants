import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  type Relation,
} from 'typeorm';

export enum NotificationType {
  LOW_STOCK = 'low_stock',
}

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: NotificationType })
  type: NotificationType;

  @Column({ type: 'text' })
  message: string;

  @ManyToOne('Ingredient', { nullable: true, onDelete: 'CASCADE' })
  ingredient: Relation<import('./ingredient.entity.js').Ingredient>;

  @Column({ type: 'uuid', nullable: true })
  ingredientId: string;

  @Column({ default: false })
  isRead: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
