import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  type Relation,
} from 'typeorm';

@Entity('purchase_items')
export class PurchaseItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne('PurchaseOrder', 'items', { onDelete: 'CASCADE' })
  purchaseOrder: Relation<import('./purchase-order.entity.js').PurchaseOrder>;

  @Column('uuid')
  purchaseOrderId: string;

  @ManyToOne('Ingredient', { onDelete: 'CASCADE' })
  ingredient: Relation<import('./ingredient.entity.js').Ingredient>;

  @Column('uuid')
  ingredientId: string;

  @Column({ type: 'decimal', precision: 10, scale: 3 })
  quantity: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: string;
}
