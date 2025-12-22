const products = [
    { id: 1, name: "商品A", price: 1000, stock: 10 },
    { id: 2, name: "商品B", price: 2000, stock: 20 },
    { id: 3, name: "商品C", price: 3000, stock: 30 },
    { id: 4, name: "商品D", price: 4000, stock: 40 },
    { id: 5, name: "商品E", price: 5000, stock: 50 },
];
export function getProductNameById(product_id: number): string | undefined {
    const product = products.find(p => p.id === product_id);
    return product ? product.name : undefined;
}

// getProductNameByIdの使用例
const id = 3;
const name = getProductNameById(id);
if (name !== undefined) {
    console.log(`商品ID ${id} の商品名は ${name} です。`);
} else {
    console.log(`商品ID ${id} は見つかりませんでした。`);
}

export function getProductPriceById(product_id: number): number | undefined {
    const product = products.find(p => p.id === product_id);
    return product ? product.price : undefined;
}