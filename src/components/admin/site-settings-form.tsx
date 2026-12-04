"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { LoaderCircle, Save } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateSiteSettings } from "@/features/site/actions";
import type { SiteFormState, SiteSettingsData } from "@/features/site/types";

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

function SubmitBar() {
  const { pending } = useFormStatus();

  return (
    <div className="sticky bottom-4 z-10 flex items-center justify-end gap-2 rounded-xl border bg-background/95 p-3 shadow-sm backdrop-blur">
      <Button type="submit" disabled={pending}>
        {pending ? (
          <LoaderCircle className="animate-spin" aria-hidden="true" />
        ) : (
          <Save aria-hidden="true" />
        )}
        {pending ? "Menyimpan..." : "Simpan pengaturan"}
      </Button>
    </div>
  );
}

const initialState: SiteFormState = {};

export function SiteSettingsForm({
  settings,
}: {
  settings: SiteSettingsData;
}) {
  const [state, formAction] = useActionState(updateSiteSettings, initialState);
  const [removeAboutImage, setRemoveAboutImage] = useState(false);

  return (
    <form action={formAction} className="space-y-5">
      {state.error ? (
        <Alert variant="destructive">
          <AlertTitle>Tidak dapat menyimpan</AlertTitle>
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}

      <input
        type="hidden"
        name="removeAboutImage"
        value={removeAboutImage ? "true" : "false"}
      />

      <Card>
        <CardHeader>
          <CardTitle>Kontak</CardTitle>
          <CardDescription>
            Nomor WhatsApp dan Instagram yang ditampilkan di situs publik.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="whatsappNumber">Nomor WhatsApp</Label>
            <Input
              id="whatsappNumber"
              name="whatsappNumber"
              defaultValue={settings.whatsappNumber}
              placeholder="08123456789"
            />
            <p className="text-xs text-muted-foreground">
              Gunakan format Indonesia, misalnya 08123456789 atau 628123456789.
            </p>
            <FieldError messages={state.fieldErrors?.whatsappNumber} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              defaultValue={settings.email}
              placeholder="halo@bakulsouvenir.id"
            />
            <FieldError messages={state.fieldErrors?.email} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="instagramUsername">Username Instagram</Label>
            <Input
              id="instagramUsername"
              name="instagramUsername"
              defaultValue={settings.instagramUsername}
              placeholder="bakul.souvenir_png"
            />
            <FieldError messages={state.fieldErrors?.instagramUsername} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="instagramUrl">URL Instagram</Label>
            <Input
              id="instagramUrl"
              name="instagramUrl"
              defaultValue={settings.instagramUrl}
              placeholder="https://instagram.com/bakul.souvenir_png"
            />
            <FieldError messages={state.fieldErrors?.instagramUrl} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lokasi</CardTitle>
          <CardDescription>
            Alamat, jam operasional, dan titik peta yang tampil di halaman publik.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="space-y-2">
            <Label htmlFor="address">Alamat</Label>
            <Textarea
              id="address"
              name="address"
              rows={3}
              defaultValue={settings.address}
            />
            <FieldError messages={state.fieldErrors?.address} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="openingHours">Jam operasional</Label>
            <Textarea
              id="openingHours"
              name="openingHours"
              rows={3}
              defaultValue={settings.openingHours}
              placeholder={"Senin–Sabtu, 08.00–17.00 WIB\nMinggu dengan perjanjian"}
            />
            <FieldError messages={state.fieldErrors?.openingHours} />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="mapLatitude">Latitude</Label>
              <Input
                id="mapLatitude"
                name="mapLatitude"
                type="number"
                step="any"
                defaultValue={settings.mapLatitude}
              />
              <FieldError messages={state.fieldErrors?.mapLatitude} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="mapLongitude">Longitude</Label>
              <Input
                id="mapLongitude"
                name="mapLongitude"
                type="number"
                step="any"
                defaultValue={settings.mapLongitude}
              />
              <FieldError messages={state.fieldErrors?.mapLongitude} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="mapUrl">URL Google Maps</Label>
              <Input
                id="mapUrl"
                name="mapUrl"
                defaultValue={settings.mapUrl}
                placeholder="https://maps.google.com/?q=..."
              />
              <FieldError messages={state.fieldErrors?.mapUrl} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tentang Kami</CardTitle>
          <CardDescription>
            Konten bagian tentang kami di beranda.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="aboutTitle">Judul</Label>
              <Input
                id="aboutTitle"
                name="aboutTitle"
                defaultValue={settings.aboutTitle}
              />
              <FieldError messages={state.fieldErrors?.aboutTitle} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="aboutSince">Teks sejak</Label>
              <Input
                id="aboutSince"
                name="aboutSince"
                defaultValue={settings.aboutSince}
                placeholder="Sejak 2018"
              />
              <FieldError messages={state.fieldErrors?.aboutSince} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="aboutDescription">Deskripsi</Label>
            <Textarea
              id="aboutDescription"
              name="aboutDescription"
              rows={6}
              defaultValue={settings.aboutDescription}
            />
            <FieldError messages={state.fieldErrors?.aboutDescription} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="aboutImage">Gambar tentang kami</Label>
            {settings.aboutImageUrl && !removeAboutImage ? (
              <div className="space-y-2">
                <img
                  src={settings.aboutImageUrl}
                  alt="Gambar tentang kami saat ini"
                  className="h-40 w-auto rounded-md border object-cover"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setRemoveAboutImage(true)}
                >
                  Hapus gambar
                </Button>
              </div>
            ) : null}
            {removeAboutImage ? (
              <div className="flex items-center gap-2">
                <p className="text-xs text-muted-foreground">
                  Gambar akan dihapus saat disimpan.
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setRemoveAboutImage(false)}
                >
                  Batalkan
                </Button>
              </div>
            ) : null}
            <Input id="aboutImage" name="aboutImage" type="file" accept="image/jpeg,image/png,image/webp" />
            <p className="text-xs text-muted-foreground">
              JPG, PNG, atau WebP. Maksimal 5 MB.
            </p>
          </div>
        </CardContent>
      </Card>

      <SubmitBar />
    </form>
  );
}
