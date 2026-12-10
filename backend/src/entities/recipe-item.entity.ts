import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  type Relation,
} from 'typeorm';

@Entity('recipe_items')
export class RecipeItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne('Dish', 'recipeItems', { onDelete: 'CASCADE' })
  dish: Relation<import('./dish.entity.js').Dish>;

  @Column('uuid')
  dishId: string;

  @ManyToOne('Ingredient', 'recipeItems', { onDelete: 'CASCADE' })
  ingredient: Relation<import('./ingredient.entity.js').Ingredient>;

  @Column('uuid')
  ingredientId: string;

  @Column({ type: 'decimal', precision: 10, scale: 3 })
  weightGross: string;

  @Column({ type: 'decimal', precision: 10, scale: 3 })
  weightNet: string;
}
