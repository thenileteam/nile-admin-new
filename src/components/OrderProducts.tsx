import type { AdminOrder, AdminOrderItem } from "@/api/ops";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow, TableSkeleton } from "@/components/primitives";
import { formatMoney } from "@/lib/format";

export const orderItemName = (item: AdminOrderItem) =>
  item.name ?? item.productName ?? item.title ?? item.product?.name ?? item.productId ?? item.id;

export const orderItemImage = (item: AdminOrderItem) => {
  const image = item.imageUrl ?? item.image;
  if (typeof image === "string") return image;
  if (image && typeof image === "object") return image.url;
  return item.product?.imageUrl ?? (typeof item.product?.image === "string" ? item.product.image : item.product?.image?.url);
};

export const orderItemUnitPrice = (item: AdminOrderItem) => {
  const value = item.unitPrice ?? item.price;
  return value === null || value === undefined ? undefined : Number(value);
};

export const orderItemLineTotal = (item: AdminOrderItem) => {
  const value = item.lineTotal ?? item.total ?? item.subtotal;
  if (value !== null && value !== undefined) return Number(value);
  const unitPrice = orderItemUnitPrice(item);
  return unitPrice === undefined ? undefined : unitPrice * Number(item.quantity ?? 0);
};

/** Products on the order: name, quantity, price and line total. */
export const OrderProducts = ({ order, loading }: { order: AdminOrder; loading: boolean }) => {
  const items = order.items?.length ? order.items : (order.orderItems ?? []);
  if (loading && items.length === 0) {
    return (
      <div className="mt-6 border-t border-ui-border pt-4" aria-busy="true">
        <p className="text-sm font-medium text-ui-text">Products ordered</p>
        <TableSkeleton rows={2} cols={4} />
      </div>
    );
  }
  if (items.length === 0) return null;
  const currency = order.currency ?? "NGN";
  const subtotal = items.reduce((sum, item) => sum + (orderItemLineTotal(item) ?? 0), 0);
  const hasPrices = items.some((item) => orderItemLineTotal(item) !== undefined);
  return (
    <div className="mt-6 border-t border-ui-border pt-4">
      <h2 className="text-sm font-medium text-ui-text">Products ordered</h2>
      <Table minWidth="520px">
        <TableHead>
          <TableRow>
            <TableHeaderCell>Product</TableHeaderCell>
            <TableHeaderCell align="right">Qty</TableHeaderCell>
            <TableHeaderCell align="right">Unit price</TableHeaderCell>
            <TableHeaderCell align="right">Total</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((item) => {
            const image = orderItemImage(item);
            const name = orderItemName(item);
            return (
              <TableRow key={item.id ?? name}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    {image ? (
                      <img src={image} alt="" className="h-10 w-10 shrink-0 rounded-card object-cover ring-1 ring-ui-border" />
                    ) : (
                      <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-card bg-ui-bg text-xs font-medium text-ui-muted ring-1 ring-ui-border">
                        {name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ui-text">{name}</p>
                      <p className="text-xs text-ui-muted">
                        {[item.sku ? `SKU ${item.sku}` : null, item.productId && item.productId !== name ? `Product ${item.productId}` : null]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell align="right">{item.quantity}</TableCell>
                <TableCell align="right">{formatMoney(orderItemUnitPrice(item), currency)}</TableCell>
                <TableCell align="right">{formatMoney(orderItemLineTotal(item), currency)}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {hasPrices ? (
        <div className="flex items-center justify-between px-4 py-3 text-sm">
          <span className="text-ui-muted">Products subtotal</span>
          <span className="font-medium text-ui-text">{formatMoney(subtotal, currency)}</span>
        </div>
      ) : null}
    </div>
  );
};
