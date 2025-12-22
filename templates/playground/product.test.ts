import { describe, it, expect } from "bun:test";
import { getProductNameById, getProductPriceById } from "./product";

describe("getProductNameById", () => {
    it("存在する商品IDの場合、商品名を返す", () => {
        expect(getProductNameById(1)).toBe("商品A");
        expect(getProductNameById(2)).toBe("商品B");
        expect(getProductNameById(3)).toBe("商品C");
        expect(getProductNameById(4)).toBe("商品D");
        expect(getProductNameById(5)).toBe("商品E");
    });

    it("存在しない商品IDの場合、undefinedを返す", () => {
        expect(getProductNameById(0)).toBeUndefined();
        expect(getProductNameById(999)).toBeUndefined();
        expect(getProductNameById(-1)).toBeUndefined();
    });
});

describe("getProductPriceById", () => {
    it("存在する商品IDの場合、価格を返す", () => {
        expect(getProductPriceById(1)).toBe(1000);
        expect(getProductPriceById(2)).toBe(2000);
        expect(getProductPriceById(3)).toBe(3000);
        expect(getProductPriceById(4)).toBe(4000);
        expect(getProductPriceById(5)).toBe(5000);
    });

    it("存在しない商品IDの場合、undefinedを返す", () => {
        expect(getProductPriceById(0)).toBeUndefined();
        expect(getProductPriceById(999)).toBeUndefined();
        expect(getProductPriceById(-1)).toBeUndefined();
    });
});

