import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  type Relation,
} from 'typeorm';

@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, length: 100 })
  name: string;

  @Column({ default: 0 })
  sortOrder: number;

  @OneToMany('Dish', 'category')
  dishes: Relation<import('./dish.entity.js').Dish[]>;
}
