import { router, usePage } from '@inertiajs/react';
import { CheckCircle2, PenTool, Trash2, Upload, Sparkles } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import type { Auth } from '@/types';

const MAX_OUTPUT_WIDTH = 360;
const MAX_OUTPUT_HEIGHT = 110;

async function processSignatureImage(file: File): Promise<{ blob: Blob; previewUrl: string }> {
    const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
    });

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('Invalid image file.'));
        image.src = dataUrl;
    });

    // Limit working canvas size for fast pixel scanning
    const maxWorkDim = 1200;
    const workScale = Math.min(1, maxWorkDim / Math.max(img.width, img.height));
    const workW = Math.max(1, Math.round(img.width * workScale));
    const workH = Math.max(1, Math.round(img.height * workScale));

    const workCanvas = document.createElement('canvas');
    workCanvas.width = workW;
    workCanvas.height = workH;
    const workCtx = workCanvas.getContext('2d');
    if (!workCtx) {
        throw new Error('Canvas 2D context unavailable.');
    }

    workCtx.drawImage(img, 0, 0, workW, workH);
    const imageData = workCtx.getImageData(0, 0, workW, workH);
    const data = imageData.data;

    let minX = workW;
    let minY = workH;
    let maxX = -1;
    let maxY = -1;

    // Remove light paper background & detect tight ink bounding box
    for (let y = 0; y < workH; y++) {
        for (let x = 0; x < workW; x++) {
            const idx = (y * workW + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const a = data[idx + 3];

            const isTransparent = a < 20;
            const isNearWhite = r > 230 && g > 230 && b > 230;

            if (isTransparent || isNearWhite) {
                data[idx + 3] = 0;
            } else {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
            }
        }
    }

    workCtx.putImageData(imageData, 0, 0);

    // Fallback if image was completely blank/white
    if (maxX < minX || maxY < minY) {
        minX = 0;
        minY = 0;
        maxX = workW - 1;
        maxY = workH - 1;
    }

    const pad = 6;
    const cropX = Math.max(0, minX - pad);
    const cropY = Math.max(0, minY - pad);
    const cropW = Math.min(workW - cropX, maxX - minX + 1 + pad * 2);
    const cropH = Math.min(workH - cropY, maxY - minY + 1 + pad * 2);

    // Auto-size proportionally to fit standard signature box
    const fitScale = Math.min(MAX_OUTPUT_WIDTH / cropW, MAX_OUTPUT_HEIGHT / cropH, 1);
    const outW = Math.max(1, Math.round(cropW * fitScale));
    const outH = Math.max(1, Math.round(cropH * fitScale));

    const outCanvas = document.createElement('canvas');
    outCanvas.width = outW;
    outCanvas.height = outH;
    const outCtx = outCanvas.getContext('2d');
    if (!outCtx) {
        throw new Error('Output canvas unavailable.');
    }

    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = 'high';
    outCtx.drawImage(workCanvas, cropX, cropY, cropW, cropH, 0, 0, outW, outH);

    const blob = await new Promise<Blob>((resolve, reject) => {
        outCanvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('Failed to encode PNG.'))),
            'image/png',
            1,
        );
    });

    return {
        blob,
        previewUrl: outCanvas.toDataURL('image/png'),
    };
}

export default function SignatureUploader() {
    const { auth } = usePage<{ auth: Auth }>().props;
    const user = auth?.user;
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [pendingBlob, setPendingBlob] = useState<Blob | null>(null);
    const [processing, setProcessing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setError(null);
        setProcessing(true);
        try {
            const result = await processSignatureImage(file);
            setPreviewUrl(result.previewUrl);
            setPendingBlob(result.blob);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'ইমেজ প্রসেস করা যায়নি।');
        } finally {
            setProcessing(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleUpload = () => {
        if (!pendingBlob) return;
        setSaving(true);
        setError(null);

        const formData = new FormData();
        formData.append('signature', pendingBlob, 'signature.png');

        router.post('/settings/profile/signature', formData, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setPendingBlob(null);
                setPreviewUrl(null);
            },
            onError: (errs) => {
                setError(errs.signature || 'স্বাক্ষর আপলোড করতে সমস্যা হয়েছে।');
            },
            onFinish: () => setSaving(false),
        });
    };

    const handleRemove = () => {
        if (!confirm('আপনি কি আপনার সংরক্ষিত স্বাক্ষর মুছে ফেলতে চান?')) return;
        setSaving(true);
        router.delete('/settings/profile/signature', {
            preserveScroll: true,
            onFinish: () => setSaving(false),
        });
    };

    const activeSignature = previewUrl || user?.signature_url || null;

    return (
        <Card className="rounded-3xl border-border/80 shadow-xs">
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                    <CardTitle className="text-base sm:text-lg font-bold flex items-center gap-2 text-foreground">
                        <PenTool className="size-5 text-primary" />
                        ডিজিটাল স্বাক্ষর (Digital Signature)
                    </CardTitle>
                    {user?.has_signature ? (
                        <Badge variant="secondary" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[11px] font-semibold">
                            <CheckCircle2 className="size-3 mr-1" />
                            স্বাক্ষর সংরক্ষিত আছে
                        </Badge>
                    ) : (
                        <Badge variant="destructive" className="text-[11px] font-semibold">
                            স্বাক্ষর আপলোড আবশ্যক
                        </Badge>
                    )}
                </div>
                <CardDescription className="text-xs">
                    সাদা কাগজে করা স্বাক্ষরের ছবি আপলোড করুন। সিস্টেম স্বয়ংক্রিয়ভাবে ব্যাকগ্রাউন্ড পরিষ্কার করে <strong>Auto-Crop</strong> ও <strong>Auto-Size</strong> করে নেবে এবং Action Plan ফর্মে যুক্ত করবে।
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <div className="flex h-24 w-full sm:w-72 items-center justify-center rounded-2xl border-2 border-dashed border-border bg-white p-3 shadow-inner">
                        {activeSignature ? (
                            <img
                                src={activeSignature}
                                alt="User Signature"
                                className="max-h-18 max-w-full object-contain"
                            />
                        ) : (
                            <span className="text-xs text-slate-400 font-medium">
                                কোনো স্বাক্ষর আপলোড করা হয়নি
                            </span>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handleFileSelect}
                            className="hidden"
                        />
                        <Button
                            type="button"
                            variant="outline"
                            disabled={processing || saving}
                            onClick={() => fileInputRef.current?.click()}
                            className="rounded-xl text-xs font-semibold h-9 cursor-pointer"
                        >
                            <Upload className="size-3.5 mr-1.5" />
                            {processing ? 'প্রসেস হচ্ছে...' : 'ছবি নির্বাচন করুন'}
                        </Button>

                        {pendingBlob && (
                            <Button
                                type="button"
                                disabled={saving}
                                onClick={handleUpload}
                                className="rounded-xl text-xs font-bold h-9 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                            >
                                <Sparkles className="size-3.5 mr-1.5" />
                                {saving ? 'সংরক্ষণ হচ্ছে...' : 'স্বাক্ষর সংরক্ষণ করুন'}
                            </Button>
                        )}

                        {user?.has_signature && !pendingBlob && (
                            <Button
                                type="button"
                                variant="ghost"
                                disabled={saving}
                                onClick={handleRemove}
                                className="rounded-xl text-xs font-semibold h-9 text-destructive hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                            >
                                <Trash2 className="size-3.5 mr-1" />
                                মুছুন
                            </Button>
                        )}
                    </div>
                </div>

                {previewUrl && (
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                        Auto-Crop ও Auto-Size সম্পন্ন হয়েছে। সংরক্ষণ করতে "স্বাক্ষর সংরক্ষণ করুন" বাটনে ক্লিক করুন।
                    </p>
                )}

                {error && <p className="text-xs text-destructive font-medium">{error}</p>}
            </CardContent>
        </Card>
    );
}
