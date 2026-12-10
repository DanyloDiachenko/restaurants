import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  type Relation,
} from 'typeorm';

@Entity('check_items')
export class CheckItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne('Check', 'items', { onDelete: 'CASCADE' })
  check: Relation<import('./check.entity.js').Check>;

  @Column('uuid')
  checkId: string;

  @ManyToOne('Dish', 'checkItems', { onDelete: 'CASCADE' })
  dish: Relation<import('./dish.entity.js').Dish>;

  @Column('uuid')
  dishId: string;

  @Column({ default: 1 })
  quantity: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  priceAtSale: string;
}
