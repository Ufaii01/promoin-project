import { categoryRepository } from "./category.repository";

export const categoryService = {
  list: () => categoryRepository.findAll(),
};
