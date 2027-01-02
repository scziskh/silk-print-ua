import crypto from 'crypto';
import path from 'path';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.ai', '.eps', '.cdr', '.psd', '.tiff', '.tif', '.png', '.jpg', '.jpeg', '.svg', '.zip', '.rar']);
const ALLOWED_DELIVERY_TYPES = new Set(['novaposhta_warehouse', 'novaposhta_courier', 'pickup']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const cleanText = (value, maxLen) =>
  String(value ?? '')
    .trim()
    .slice(0, maxLen);

const sanitizeFilename = (rawName) => {
  const base = path.basename(String(rawName || 'file'));
  return base.replace(/[^a-zA-Z0-9._\-\u0400-\u04FF ]+/g, '_').slice(0, 120);
};

export async function POST(request) {
  try {
    const formData = await request.formData();

    const fullName = cleanText(formData.get('fullName'), 120);
    const phone = cleanText(formData.get('phone'), 30);
    const email = cleanText(formData.get('email'), 120);
    const deliveryType = cleanText(formData.get('deliveryType'), 40);
    const cityName = cleanText(formData.get('cityName'), 120);
    const cityRef = cleanText(formData.get('cityRef'), 64);
    const warehouseName = cleanText(formData.get('warehouseName'), 200);
    const warehouseRef = cleanText(formData.get('warehouseRef'), 64);
    const streetAddress = cleanText(formData.get('streetAddress'), 200);
    const comment = cleanText(formData.get('comment'), 2000);
    const rawOrderParams = cleanText(formData.get('orderParamsJson'), 15000);

    if (fullName.length < 2) {
      return NextResponse.json({ ok: false, error: 'INVALID_NAME' }, { status: 400 });
    }

    const digitsCount = (phone.match(/\d/g) || []).length;
    if (digitsCount < 7 || phone.length > 30) {
      return NextResponse.json({ ok: false, error: 'INVALID_PHONE' }, { status: 400 });
    }

    if (email && !EMAIL_RE.test(email)) {
      return NextResponse.json({ ok: false, error: 'INVALID_EMAIL' }, { status: 400 });
    }

    if (!ALLOWED_DELIVERY_TYPES.has(deliveryType)) {
      return NextResponse.json({ ok: false, error: 'INVALID_DELIVERY_TYPE' }, { status: 400 });
    }

    if (deliveryType === 'novaposhta_warehouse' && (!cityName || !warehouseName)) {
      return NextResponse.json({ ok: false, error: 'MISSING_WAREHOUSE' }, { status: 400 });
    }

    if (deliveryType === 'novaposhta_courier' && (!cityName || !streetAddress)) {
      return NextResponse.json({ ok: false, error: 'MISSING_ADDRESS' }, { status: 400 });
    }

    let orderParams = null;
    if (rawOrderParams) {
      try {
        const parsed = JSON.parse(rawOrderParams);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          orderParams = parsed;
        }
      } catch {
        return NextResponse.json({ ok: false, error: 'INVALID_ORDER_PARAMS' }, { status: 400 });
      }
    }

    let attachmentMeta = null;
    const uploadedFile = formData.get('file');
    if (uploadedFile && typeof uploadedFile === 'object' && typeof uploadedFile.size === 'number' && uploadedFile.size > 0) {
      if (uploadedFile.size > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json({ ok: false, error: 'FILE_TOO_LARGE' }, { status: 400 });
      }
      const safeName = sanitizeFilename(uploadedFile.name);
      const ext = path.extname(safeName).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext)) {
        return NextResponse.json({ ok: false, error: 'FILE_TYPE_NOT_ALLOWED' }, { status: 400 });
      }
      attachmentMeta = {
        fileName: safeName,
        size: uploadedFile.size,
        mimeType: cleanText(uploadedFile.type, 80),
      };
    }

    const orderNumber = `SP-${crypto.randomInt(100000, 999999)}`;

    // Safe structured record (ready to forward to email/Telegram/CRM or insert into DB)
    const orderRecord = {
      orderNumber,
      createdAt: new Date().toISOString(),
      customer: { fullName, phone, email: email || null },
      delivery: {
        type: deliveryType,
        cityName: cityName || null,
        cityRef: cityRef || null,
        warehouseName: warehouseName || null,
        warehouseRef: warehouseRef || null,
        streetAddress: streetAddress || null,
      },
      attachment: attachmentMeta,
      comment: comment || null,
      product: orderParams?.productTitle ? cleanText(orderParams.productTitle, 160) : null,
      itemsCount: Array.isArray(orderParams?.rows) ? orderParams.rows.length : 0,
    };

    console.info(
      '[Silk Print Order Created]',
      JSON.stringify({
        orderNumber: orderRecord.orderNumber,
        deliveryType: orderRecord.delivery.type,
        hasAttachment: Boolean(attachmentMeta),
        itemsCount: orderRecord.itemsCount,
      }),
    );

    return NextResponse.json(
      {
        ok: true,
        orderNumber,
        attachmentName: attachmentMeta?.fileName || null,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error('[Silk Print Order Error]', error?.message || error);
    return NextResponse.json({ ok: false, error: 'SERVER_ERROR' }, { status: 500 });
  }
}
