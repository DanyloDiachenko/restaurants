import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  type Relation,
} from 'typeorm';

export enum StockMovementType {
  SALE_WRITEOFF = 'sale_writeoff',
  PURCHASE = 'purchase',
  MANUAL = 'manual',
}

@Entity('stock_movements')
export class StockMovement {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne('Ingredient', 'stockMovements', { onDelete: 'CASCADE' })
  ingredient: Relation<import('./ingredient.entity.js').Ingredient>;

  @Column('uuid')
  ingredientId: string;

  @Column({ type: 'decimal', precision: 10, scale: 3 })
  quantity: string;

  @Column({ type: 'enum', enum: StockMovementType })
  type: StockMovementType;

  @Column({ type: 'uuid', nullable: true })
  checkId: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
