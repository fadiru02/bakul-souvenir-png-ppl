import { DeleteDialog } from "@/components/admin/delete-dialog";
import { HomepageDocumentDialog } from "@/components/admin/homepage-document-dialog";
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
import { deleteHomepageDocument } from "@/features/site/actions";
import type { HomepageDocumentData } from "@/features/site/types";

export function HomepageDocumentTable({
  documents,
}: {
  documents: HomepageDocumentData[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Daftar Dokumentasi</CardTitle>
        <CardDescription>
          Item aktif akan ditampilkan di bagian portofolio beranda.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {documents.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Belum ada dokumentasi. Tambahkan item pertama.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Dokumentasi</TableHead>
                <TableHead>Tag</TableHead>
                <TableHead>Urutan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[100px] text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {documents.map((document) => (
                <TableRow key={document.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <img
                        src={document.imageUrl}
                        alt={document.title}
                        className="size-12 rounded-md border object-cover"
                      />
                      <div className="min-w-0">
                        <p className="font-medium">{document.title}</p>
                        <p className="max-w-md truncate text-xs text-muted-foreground">
                          {document.quote}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{document.tag}</TableCell>
                  <TableCell>{document.sortOrder}</TableCell>
                  <TableCell>
                    <Badge variant={document.isActive ? "default" : "secondary"}>
                      {document.isActive ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <HomepageDocumentDialog document={document} />
                      <DeleteDialog
                        action={deleteHomepageDocument.bind(null, document.id)}
                        title="Hapus dokumentasi?"
                        description={`Dokumentasi "${document.title}" akan dihapus dari beranda.`}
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
