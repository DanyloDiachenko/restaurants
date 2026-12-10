import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  CreateDateColumn,
  type Relation,
} from 'typeorm';

@Entity('suppliers')
export class Supplier {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 200 })
  name: string;

  @Column({ nullable: true, length: 255 })
  contactInfo: string;

  @Column({ nullable: true, length: 500 })
  address: string;

  @OneToMany('Ingredient', 'supplier')
  ingredients: Relation<import('./ingredient.entity.js').Ingredient[]>;

  @OneToMany('PurchaseOrder', 'supplier')
  purchaseOrders: Relation<import('./purchase-order.entity.js').PurchaseOrder[]>;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
