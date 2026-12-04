"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { LoaderCircle, Pencil, Plus } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  createHomepageDocument,
  updateHomepageDocument,
} from "@/features/site/actions";
import type { HomepageDocumentData, SiteFormState } from "@/features/site/types";

function FieldError({ messages }: { messages?: string[] }) {
  if (!messages?.length) return null;
  return (
    <div className="space-y-1">
      {messages.map((message) => (
        <p key={message} className="text-xs text-destructive">
          {message}
        </p>
      ))}
    </div>
  );
}

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      {pending ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
      {pending ? "Menyimpan..." : label}
    </Button>
  );
}

const initialState: SiteFormState = {};

export function HomepageDocumentDialog({
  document,
}: {
  document?: HomepageDocumentData;
}) {
  const [open, setOpen] = useState(false);
  const action = document
    ? updateHomepageDocument.bind(null, document.id)
    : createHomepageDocument;
  const [state, formAction] = useActionState(action, initialState);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {document ? (
          <Button variant="ghost" size="icon-sm">
            <Pencil aria-hidden="true" />
            <span className="sr-only">Edit dokumentasi</span>
          </Button>
        ) : (
          <Button>
            <Plus aria-hidden="true" />
            Tambah Dokumentasi
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {document ? "Edit Dokumentasi" : "Tambah Dokumentasi"}
          </DialogTitle>
          <DialogDescription>
            Dokumentasi/portofolio yang ditampilkan di beranda situs publik.
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} className="space-y-4">
          {state.error ? (
            <Alert variant="destructive">
              <AlertTitle>Tidak dapat menyimpan</AlertTitle>
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor={`doc-title-${document?.id ?? "new"}`}>Judul</Label>
            <Input
              id={`doc-title-${document?.id ?? "new"}`}
              name="title"
              defaultValue={document?.title ?? ""}
              placeholder="Pernikahan Nadia & Arif"
            />
            <FieldError messages={state.fieldErrors?.title} />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`doc-tag-${document?.id ?? "new"}`}>Tag</Label>
            <Input
              id={`doc-tag-${document?.id ?? "new"}`}
              name="tag"
              defaultValue={document?.tag ?? ""}
              placeholder="Wedding • 350 pcs"
            />
            <FieldError messages={state.fieldErrors?.tag} />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`doc-quote-${document?.id ?? "new"}`}>Kutipan</Label>
            <Textarea
              id={`doc-quote-${document?.id ?? "new"}`}
              name="quote"
              rows={3}
              defaultValue={document?.quote ?? ""}
              placeholder="Tamu suka sekali, semua detail nama tercetak rapi."
            />
            <FieldError messages={state.fieldErrors?.quote} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`doc-sort-${document?.id ?? "new"}`}>Urutan</Label>
              <Input
                id={`doc-sort-${document?.id ?? "new"}`}
                name="sortOrder"
                type="number"
                min={0}
                defaultValue={document?.sortOrder ?? 0}
              />
              <FieldError messages={state.fieldErrors?.sortOrder} />
            </div>

            <div className="flex items-end gap-2 pb-2">
              <Checkbox
                id={`doc-active-${document?.id ?? "new"}`}
                name="isActive"
                defaultChecked={document?.isActive ?? true}
              />
              <Label htmlFor={`doc-active-${document?.id ?? "new"}`}>Aktif</Label>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`doc-image-${document?.id ?? "new"}`}>Gambar</Label>
            {document?.imageUrl ? (
              <img
                src={document.imageUrl}
                alt={document.title}
                className="h-32 w-auto rounded-md border object-cover"
              />
            ) : null}
            <Input
              id={`doc-image-${document?.id ?? "new"}`}
              name="image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
            />
            <p className="text-xs text-muted-foreground">
              {document
                ? "Kosongkan jika tidak ingin mengganti gambar."
                : "Wajib diunggah. JPG, PNG, atau WebP, maksimal 5 MB."}
            </p>
            <FieldError messages={state.fieldErrors?.image} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <SubmitButton label={document ? "Simpan perubahan" : "Tambah dokumentasi"} />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
