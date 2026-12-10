import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
  type Relation,
} from 'typeorm';

export enum DishStatus {
  ACTIVE = 'active',
  HIDDEN = 'hidden',
}

@Entity('dishes')
export class Dish {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, length: 200 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @ManyToOne('Category', 'dishes', { onDelete: 'SET NULL' })
  category: Relation<import('./category.entity.js').Category>;

  @Column({ type: 'uuid', nullable: true })
  categoryId: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: string;

  @Column({ nullable: true })
  prepTime: number;

  @Column({ nullable: true, length: 500 })
  photoUrl: string;

  @Column({ type: 'enum', enum: DishStatus, default: DishStatus.ACTIVE })
  status: DishStatus;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  foodCost: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  foodCostPct: string;

  @OneToMany('RecipeItem', 'dish', { cascade: true })
  recipeItems: Relation<import('./recipe-item.entity.js').RecipeItem[]>;

  @OneToMany('CheckItem', 'dish')
  checkItems: Relation<import('./check-item.entity.js').CheckItem[]>;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
