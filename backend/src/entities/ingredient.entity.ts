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

@Entity('ingredients')
export class Ingredient {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 200 })
  name: string;

  @Column({ length: 20 })
  unit: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  pricePerUnit: string;

  @Column({ type: 'decimal', precision: 10, scale: 3, default: 0 })
  currentStock: string;

  @Column({ type: 'decimal', precision: 10, scale: 3, default: 0 })
  minThreshold: string;

  @ManyToOne('Supplier', 'ingredients', { nullable: true, onDelete: 'SET NULL' })
  supplier: Relation<import('./supplier.entity.js').Supplier>;

  @Column({ type: 'uuid', nullable: true })
  supplierId: string;

  @OneToMany('RecipeItem', 'ingredient')
  recipeItems: Relation<import('./recipe-item.entity.js').RecipeItem[]>;

  @OneToMany('StockMovement', 'ingredient')
  stockMovements: Relation<import('./stock-movement.entity.js').StockMovement[]>;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
