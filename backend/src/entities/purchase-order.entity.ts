import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
  type Relation,
} from 'typeorm';

export enum PurchaseOrderStatus {
  PENDING = 'pending',
  DELIVERED = 'delivered',
}

@Entity('purchase_orders')
export class PurchaseOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne('Supplier', 'purchaseOrders', { onDelete: 'CASCADE' })
  supplier: Relation<import('./supplier.entity.js').Supplier>;

  @Column('uuid')
  supplierId: string;

  @Column({
    type: 'enum',
    enum: PurchaseOrderStatus,
    default: PurchaseOrderStatus.PENDING,
  })
  status: PurchaseOrderStatus;

  @Column({ type: 'date', nullable: true })
  expectedDate: string;

  @ManyToOne('User', { onDelete: 'SET NULL' })
  createdBy: Relation<import('./user.entity.js').User>;

  @Column({ type: 'uuid', nullable: true })
  createdById: string;

  @OneToMany('PurchaseItem', 'purchaseOrder', { cascade: true })
  items: Relation<import('./purchase-item.entity.js').PurchaseItem[]>;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
