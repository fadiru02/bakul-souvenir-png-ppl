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
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  addFeaturedProduct,
  updateFeaturedProduct,
} from "@/features/site/actions";
import type {
  FeaturedProductCandidate,
  HomepageFeaturedProductData,
  SiteFormState,
} from "@/features/site/types";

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

export function FeaturedProductDialog({
  featured,
  candidates,
}: {
  featured?: HomepageFeaturedProductData;
  candidates: FeaturedProductCandidate[];
}) {
  const [open, setOpen] = useState(false);
  const action = featured
    ? updateFeaturedProduct.bind(null, featured.id)
    : addFeaturedProduct;
  const [state, formAction] = useActionState(action, initialState);

  const availableCandidates = featured
    ? candidates
    : candidates.filter((candidate) => candidate.status === "ACTIVE");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {featured ? (
          <Button variant="ghost" size="icon-sm">
            <Pencil aria-hidden="true" />
            <span className="sr-only">Edit produk unggulan</span>
          </Button>
        ) : (
          <Button disabled={availableCandidates.length === 0}>
            <Plus aria-hidden="true" />
            Tambah Produk Unggulan
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {featured ? "Edit Produk Unggulan" : "Tambah Produk Unggulan"}
          </DialogTitle>
          <DialogDescription>
            Produk unggulan aktif akan ditampilkan di beranda.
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
            <Label htmlFor={`featured-product-${featured?.id ?? "new"}`}>
              Produk
            </Label>
            {featured ? (
              <>
                <Input value={featured.name} disabled />
                <input type="hidden" name="productId" value={featured.productId} />
              </>
            ) : (
              <NativeSelect
                id={`featured-product-new`}
                name="productId"
                defaultValue=""
              >
                <NativeSelectOption value="" disabled>
                  Pilih produk ACTIVE
                </NativeSelectOption>
                {availableCandidates.map((candidate) => (
                  <NativeSelectOption key={candidate.id} value={candidate.id}>
                    {candidate.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            )}
            <FieldError messages={state.fieldErrors?.productId} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`featured-sort-${featured?.id ?? "new"}`}>Urutan</Label>
              <Input
                id={`featured-sort-${featured?.id ?? "new"}`}
                name="sortOrder"
                type="number"
                min={0}
                defaultValue={featured?.sortOrder ?? 0}
              />
              <FieldError messages={state.fieldErrors?.sortOrder} />
            </div>

            <div className="flex items-end gap-2 pb-2">
              <Checkbox
                id={`featured-active-${featured?.id ?? "new"}`}
                name="isActive"
                defaultChecked={featured?.isActive ?? true}
              />
              <Label htmlFor={`featured-active-${featured?.id ?? "new"}`}>Aktif</Label>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <SubmitButton label={featured ? "Simpan perubahan" : "Tambah produk"} />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
