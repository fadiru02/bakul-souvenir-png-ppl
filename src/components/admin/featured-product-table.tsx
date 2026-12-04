import { DeleteDialog } from "@/components/admin/delete-dialog";
import { FeaturedProductDialog } from "@/components/admin/featured-product-dialog";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { deleteFeaturedProduct } from "@/features/site/actions";
import type {
  FeaturedProductCandidate,
  HomepageFeaturedProductData,
} from "@/features/site/types";
import { formatRupiah } from "@/lib/format";

const statusLabel: Record<string, string> = {
  ACTIVE: "Active",
  DRAFT: "Draft",
  ARCHIVED: "Archived",
};

export function FeaturedProductTable({
  featured,
  candidates,
}: {
  featured: HomepageFeaturedProductData[];
  candidates: FeaturedProductCandidate[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Daftar Produk Unggulan</CardTitle>
        <CardDescription>
          Hanya produk ACTIVE yang aktif di daftar ini yang tampil di beranda.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {featured.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Belum ada produk unggulan. Tambahkan produk dari katalog.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produk</TableHead>
                <TableHead>Status Produk</TableHead>
                <TableHead>Urutan</TableHead>
                <TableHead>Tampil</TableHead>
                <TableHead className="w-[100px] text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {featured.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {item.primaryImageUrl ? (
                        <img
                          src={item.primaryImageUrl}
                          alt={item.name}
                          className="size-12 rounded-md border object-cover"
                        />
                      ) : (
                        <div className="size-12 rounded-md border bg-muted" />
                      )}
                      <div className="min-w-0">
                        <p className="font-medium">{item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatRupiah(item.price)}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={item.status === "ACTIVE" ? "default" : "secondary"}
                    >
                      {statusLabel[item.status] ?? item.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{item.sortOrder}</TableCell>
                  <TableCell>
                    <Badge variant={item.isActive ? "default" : "secondary"}>
                      {item.isActive ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <FeaturedProductDialog featured={item} candidates={candidates} />
                      <DeleteDialog
                        action={deleteFeaturedProduct.bind(null, item.id)}
                        title="Hapus produk unggulan?"
                        description={`"${item.name}" akan dihapus dari daftar produk unggulan beranda.`}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
