import { notFound } from "../../common/errors/http-error";
import { brandAdminRepository } from "./brand.admin.repository";

export interface BrandInput {
  name: string;
  slug: string;
  logoUrl?: string | null;
  description?: string | null;
  tags?: string[];
  categoryId: number;
}

export interface BranchInput {
  name: string;
  address: string;
  city: string;
  latitude?: number | null;
  longitude?: number | null;
  openTime?: string | null;
  closeTime?: string | null;
}

function serializeBranch<T extends { latitude: unknown; longitude: unknown }>(b: T) {
  return {
    ...b,
    latitude: b.latitude == null ? null : Number(b.latitude),
    longitude: b.longitude == null ? null : Number(b.longitude),
  };
}

export const brandAdminService = {
  async listBrands() {
    const rows = await brandAdminRepository.findAllBrands();
    return rows.map((b) => ({
      ...b,
      branches: b.branches.map(serializeBranch),
    }));
  },

  async createBrand(input: BrandInput) {
    const cat = await brandAdminRepository.findCategoryById(input.categoryId);
    if (!cat) throw notFound("Kategori tidak ditemukan");
    return brandAdminRepository.createBrand({
      name: input.name,
      slug: input.slug,
      logoUrl: input.logoUrl ?? null,
      description: input.description ?? null,
      tags: input.tags ?? [],
      categoryId: input.categoryId,
    });
  },

  async updateBrand(id: number, input: Partial<BrandInput>) {
    const existing = await brandAdminRepository.findBrandById(id);
    if (!existing) throw notFound("Brand tidak ditemukan");
    if (input.categoryId !== undefined) {
      const cat = await brandAdminRepository.findCategoryById(input.categoryId);
      if (!cat) throw notFound("Kategori tidak ditemukan");
    }
    return brandAdminRepository.updateBrand(id, input);
  },

  async createBranch(brandId: number, input: BranchInput) {
    const brand = await brandAdminRepository.findBrandById(brandId);
    if (!brand) throw notFound("Brand tidak ditemukan");
    const row = await brandAdminRepository.createBranch({
      brandId,
      name: input.name,
      address: input.address,
      city: input.city,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      openTime: input.openTime ?? null,
      closeTime: input.closeTime ?? null,
    });
    return serializeBranch(row);
  },

  async updateBranch(id: number, input: Partial<BranchInput>) {
    const existing = await brandAdminRepository.findBranchById(id);
    if (!existing) throw notFound("Cabang tidak ditemukan");
    const row = await brandAdminRepository.updateBranch(id, input);
    return serializeBranch(row);
  },
};
