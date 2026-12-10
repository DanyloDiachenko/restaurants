import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
  type Relation,
} from 'typeorm';

export enum CheckStatus {
  OPEN = 'open',
  PAID = 'paid',
}

export enum PaymentMethod {
  CASH = 'cash',
  CARD = 'card',
}

@Entity('checks')
export class Check {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne('RestaurantTable', 'checks', { onDelete: 'CASCADE' })
  table: Relation<import('./table.entity.js').RestaurantTable>;

  @Column('uuid')
  tableId: string;

  @ManyToOne('User', 'checks', { onDelete: 'CASCADE' })
  waiter: Relation<import('./user.entity.js').User>;

  @Column('uuid')
  waiterId: string;

  @CreateDateColumn({ type: 'timestamptz' })
  openedAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  closedAt: Date;

  @Column({ type: 'enum', enum: CheckStatus, default: CheckStatus.OPEN })
  status: CheckStatus;

  @Column({
    type: 'enum',
    enum: PaymentMethod,
    nullable: true,
  })
  paymentMethod: PaymentMethod;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  total: string;

  @OneToMany('CheckItem', 'check', { cascade: true })
  items: Relation<import('./check-item.entity.js').CheckItem[]>;
}
