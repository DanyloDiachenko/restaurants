import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  type Relation,
} from 'typeorm';

export enum TableStatus {
  FREE = 'free',
  OCCUPIED = 'occupied',
  AWAITING_PAYMENT = 'awaiting_payment',
}

@Entity('tables')
export class RestaurantTable {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  number: number;

  @Column({ default: 4 })
  capacity: number;

  @Column({ type: 'enum', enum: TableStatus, default: TableStatus.FREE })
  status: TableStatus;

  @OneToMany('Check', 'table')
  checks: Relation<import('./check.entity.js').Check[]>;
}
