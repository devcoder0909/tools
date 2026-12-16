export interface SearchGuide {
  slug: string;
  title: string;
  description: string;
  answer: string;
  focusKeyword?: string;
  updated: string;
  published?: string;
  tools: string[];
  sections: { id: string; title: string; body: string }[];
  faqs?: { q: string; a: string }[];
  sources: { name: string; url: string }[];
}

export const searchGuides: SearchGuide[] = [
  {
    "slug": "heic-vs-jpg-apple-format-guide",
    "title": "HEIC vs JPG: Apple Formats & Local Conversion Guide",
    "description": "Compare HEIC vs JPG formats. Learn why iPhones use HEIF compression, how compatibility differs, and how to convert HEIC to JPG securely in your browser.",
    "focusKeyword": "heic vs jpg",
    "answer": "HEIC uses modern HEVC compression to store photos at roughly half the file size of JPEG while offering 10-bit and 16-bit color depth. However, Windows, Android, and most desktop browsers lack native HEIC rendering, making browser-based conversion to JPEG essential for universal compatibility.",
    "updated": "2026-12-16",
    "tools": [
      "heic-to-jpg",
      "image-compressor",
                ],
    "sections": [
      {
        "id": "compression-science",
        "title": "HEVC Intracoding vs Discrete Cosine Transform",
        "body": "The fundamental efficiency gap between HEIC (High Efficiency Image Container) and JPEG stems from two decades of video and image coding evolution. Standard JPEG relies on the **Discrete Cosine Transform (DCT)** operating on fixed 8x8 pixel blocks. While revolutionary when standardized in 1992, 8x8 block partitioning forces high-contrast boundaries to create noticeable blockiness and ringing artifacts when heavily compressed.\n\nIn contrast, HEIC employs the High Efficiency Video Coding (HEVC / H.265) intra-frame standard. Instead of rigid 8x8 blocks, HEIC uses variable-size **Coding Tree Units (CTUs)** ranging from 4x4 up to 32x32 pixels, coupled with directional intra-prediction across 35 distinct spatial angles. This architectural advantage allows HEIC to allocate bits dynamically: smooth gradients like skies receive large prediction blocks with minimal overhead, while complex textures like foliage receive dense spatial quantization. The empirical result is a 40% to 50% byte savings compared to JPEG at identical Peak Signal-to-Noise Ratio (PSNR) benchmarks."
      },
      {
        "id": "color-depth-and-hdr",
        "title": "Bit Depth and Dynamic Range: 8-Bit sRGB vs 10-Bit HDR",
        "body": "Beyond raw file size reduction, HEIC fundamentally outperforms legacy JPEG in color representation:\n\n| Specification | Legacy JPEG (JFIF) | Apple HEIC / HEIF |\n| --- | --- | --- |\n| Color Channel Depth | Strict 8-bit (256 shades/channel) | 10-bit & 12-bit (1,024 to 4,096 shades) |\n| Total Color Palette | 16.7 Million Colors | Over 1.07 Billion Colors |\n| Color Space Support | Standard sRGB | Display P3 Wide Gamut |\n| High Dynamic Range | SDR Only | ISO 21496-1 Gain Map HDR |\n| Alpha Transparency | Not Supported | Native 8-bit/16-bit Auxiliary Layer |\n| Multi-Image Sequences | Single Image Only | Bursts, Live Photos & Stereo Depth |\n\nBecause iPhones capture photos using Wide Color (Display P3) sensors, converting a photo from HEIC to standard 8-bit JPEG inevitably maps wide-gamut shades into narrower sRGB boundaries. However, JPEG remains the universal standard for web publishing, legacy enterprise systems, and cross-platform document submissions."
      },
      {
        "id": "compatibility-breakdown",
        "title": "Cross-Platform Compatibility and Software Support Matrix",
        "body": "While Apple introduced HEIF as default in iOS 11 and macOS High Sierra, desktop operating systems and web applications exhibit uneven support:\n\n- **Windows 10 & Windows 11:** Windows does not decode HEIC natively out of the box. Users must download the paid HEVC Video Extensions from the Microsoft Store or install third-party decoders.\n- **Android Devices:** Android 9 (Pie) and later include native HEIC decoding, but older handsets and custom OEM skins frequently fail to render HEIC files in messaging apps.\n- **Web Browsers:** As of 2026, Apple Safari natively renders HEIC images, while Google Chrome, Mozilla Firefox, and Microsoft Edge do not support inline HEIC decoding due to HEVC patent licensing fees.\n- **Government and Job Application Portals:** Most visa, passport, and university portals reject `.heic` and `.heif` extensions, requiring strict `.jpg` or `.png` submissions."
      },
      {
        "id": "client-side-conversion-engine",
        "title": "How Client-Side WebAssembly Protects Your Private Photos",
        "body": "Most online file converters force users to upload personal camera photos, family albums, and confidential receipts to remote cloud servers. This traditional server-side conversion architecture creates severe privacy hazards, long queue delays, and risks unauthorized data mining.\n\nZixTool operates differently. Our [HEIC to JPG converter](/heic-to-jpg/) runs an optimized WebAssembly (Wasm) binary of `libheif` compiled directly into your web browser. When you drop a photo onto the canvas:\n\n1. The HEIC binary stream is read into isolated browser memory (`ArrayBuffer`).\n2. The WebAssembly decoder unpacks the HEVC bitstream into raw RGBA pixel arrays in RAM.\n3. The browser canvas re-encodes the uncompressed pixels into standard JPEG or PNG buffers.\n4. The resulting file is generated locally as an Object URL (`blob:`) ready for instant download.\n\nAt no point is a single byte transmitted across the network, ensuring complete confidentiality for sensitive personal documents."
      },
      {
        "id": "iphone-settings-and-workflow",
        "title": "iPhone Camera Settings: High Efficiency vs Most Compatible",
        "body": "If you frequently transfer photos to a Windows PC or web portals without wanting to convert each file manually, you can change your iPhone default capture format:\n\n1. Open your iPhone **Settings** app.\n2. Scroll down and tap **Camera**.\n3. Tap **Formats** at the top of the menu.\n4. Select **Most Compatible** instead of **High Efficiency**.\n\n*Note on Tradeoffs:* Selecting *Most Compatible* forces your iPhone to record 1080p video and 12MP photos in standard H.264 and JPEG, consuming approximately double the internal storage. For 4K 60fps video and Cinematic mode, Apple requires *High Efficiency*. Keeping your iPhone in *High Efficiency* and using our instant browser-based [HEIC to JPG converter](/heic-to-jpg/) allows you to enjoy maximum storage savings on device while retaining the ability to produce universal JPEGs whenever needed."
      }
    ],
    "sources": [
      {
        "name": "ISO/IEC 23008-12: High Efficiency Image File Format (HEIF)",
        "url": "https://www.iso.org/standard/66067.html"
      },
      {
        "name": "Apple Developer: Working with HEIF and HEVC",
        "url": "https://developer.apple.com/documentation/avfoundation/cameras_and_media_capture/capturing_still_and_live_photos"
      },
      {
        "name": "W3C Image Formats and Web Architecture Documentation",
        "url": "https://www.w3.org/TR/web-images/"
      }
    ]
  },
  {
    "slug": "image-compression-lossy-vs-lossless",
    "title": "Lossy vs Lossless Image Compression: Formats & Web Speed",
    "description": "Understand lossy vs lossless image compression. Compare MozJPEG, WebP, and AVIF algorithms to optimize website images without quality degradation.",
    "focusKeyword": "lossy vs lossless image compression",
    "answer": "Lossless compression (PNG, WebP Lossless) keeps 100% of your original pixels cleanly intact, making it best for screenshots and sharp text. Lossy compression (MozJPEG, WebP, AVIF) drops tiny color details the eye rarely notices, shrinking photo sizes by 60% to 85% for faster web loading.",
    "updated": "2026-12-16",
    "tools": [
      "image-compressor",
            "compress-image-to-50kb",
      "compress-image-to-100kb",
      "compress-image-to-200kb"
    ],
    "sections": [
      {
        "id": "compression-mechanics",
        "title": "Lossless Coding vs. Lossy Shrinking",
        "body": "Image files shrink using two clear methods:\n\n- **Lossless Files:** Tools find repeated pixel patterns without losing a single byte. When reopened, the image stays identical to the source. Pick **PNG** or **WebP Lossless** for charts, logos, UI screens, and clean typography.\n- **Lossy Files:** Your eyes notice bright-vs-dark shifts far more than tiny color shifts. Lossy encoders keep crisp shapes while dropping faint color noise. That trade-off cuts photo file weight fast without hurting how real photos look."
      },
      {
        "id": "chroma-subsampling-explained",
        "title": "Chroma Subsampling: 4:4:4 vs 4:2:2 vs 4:2:0",
        "body": "Encoders first split RGB colors into brightness (**Y**) and two color signals (**Cb**, **Cr**):\n\n1. **4:4:4 (Full Color):** Keeps every pixel sharp across all color channels. Great for bright red text, sharp charts, and app icons.\n2. **4:2:2 (Half Width):** Stores half the color resolution sideways. Common in studio camera video.\n3. **4:2:0 (Quarter Color):** Keeps crisp brightness while shrinking color grids. Because photos blend smoothly, 4:2:0 cuts file weight cleanly with almost no visible blur."
      },
      {
        "id": "codec-performance-comparison",
        "title": "Codec Benchmark: MozJPEG vs. WebP vs. AVIF",
        "body": "Pick the image format that balances small size and fast browser loading:\n\n| Format | Size Savings | Speed to Decode | Browser Support | Best Use Case |\n| --- | --- | --- | --- | --- |\n| MozJPEG | Standard baseline | Very fast | 100% support | Email photos and legacy web pages |\n| WebP | 25%–34% smaller | Fast | 97.5% global | Web stores, blogs, and clean thumbnails |\n| AVIF | 40%–55% smaller | Medium | 93% modern | Fast hero photos and mobile sites |\n\nServing WebP with JPEG fallbacks helps sites hit fast Core Web Vitals targets (`LCP` under 2.5 seconds)."
      },
      {
        "id": "quality-factor-thresholds",
        "title": "Best Quality Setting: Why 75–85 Works Best",
        "body": "Quality sliders tune how aggressively the tool drops fine noise:\n\n- **Quality 90 to 100:** Files grow two to four times bigger for gains only visible under zoom.\n- **Quality 75 to 85 (Sweet Spot):** Keeps clear photos sharp while removing 65% to 80% of raw bytes.\n- **Quality 50 to 70:** Shows soft gradients in skies, yet hits tiny file size limits quickly.\n\nUse preset targets like [Compress Image to 50KB](/compress-image-to-50kb/) or [Compress Image to 100KB](/compress-image-to-100kb/) to pass strict portal size caps fast."
      },
      {
        "id": "browser-canvas-optimization",
        "title": "Fast Local Browser Encoding With Zero Uploads",
        "body": "ZixTool shrinks photos straight inside your browser window. Your image never uploads to a remote cloud disk. That keeps private scans secure and delivers instant previews before you save."
      }
    ],
    "sources": [
      {
        "name": "Google Developers: Image Optimization Guide",
        "url": "https://web.dev/fast/#optimize-your-images"
      },
      {
        "name": "IETF RFC 7932: Brotli / Lossless Compression Standards",
        "url": "https://www.rfc-editor.org/rfc/rfc7932"
      },
      {
        "name": "W3C PNG Specification (Third Edition)",
        "url": "https://www.w3.org/TR/png-3/"
      }
    ]
  },
  {
    slug: 'image-upload-requirements',
    title: 'Image Upload Requirements: Photo & KB Guide',
    description: 'Fix image upload requirements and rejected photo errors. Check KB limits, pixel dimensions, and format rules with our practical troubleshooting guide.',
    focusKeyword: 'image upload requirements',
    answer: 'A photo can meet a KB limit and still be rejected. Check the actual file format, width and height, byte size, and any crop or background rules separately. Change only the property that fails the destination’s instructions.',
    updated: '2026-12-16',
    tools: ['image-compressor', 'resize-image', 'compress-image-to-50kb', 'compress-image-to-100kb', 'compress-image-to-200kb', 'heic-to-jpg'],
    sections: [
      { id: 'read-the-error', title: 'Start with the requirement that failed', body: `Keep the original photo and read the error message before trying another export. Meeting strict **image upload requirements** means understanding why “unsupported file type”, “image too large”, and “incorrect dimensions” describe completely different problems. Repeated compression will not fix all three.


Write down the accepted extensions, maximum bytes or KB, required pixel dimensions, and any minimum size. If the page asks for a specific crop, background, or recent photograph, treat that as a separate requirement. Requirements vary by issuing authority and application; do not rely on a generic “passport size” preset as proof of acceptance.

For example, suppose a portal asks for JPEG, 600 by 600 pixels, and less than 200KB. A 150KB PNG still has the wrong format. A 150KB JPEG measuring 1200 by 800 has the wrong dimensions. A correctly sized square JPEG weighing 250KB needs compression. This checklist separates those cases so you can choose one appropriate tool.` },
      { id: 'bytes-and-pixels', title: 'File size in KB is different from dimensions in pixels', body: `Pixels describe the width and height of the decoded picture. Bytes describe the stored file. Two images with identical dimensions can have very different file sizes because their content, format, and compression settings differ.

Check the exact byte count where your file manager or tool exposes it. A label of 200KB may mean 200,000 bytes or 204,800 bytes, depending on the software. A rounded display can hide a file that is slightly over the portal’s limit. When the unit is ambiguous, aim comfortably below the limit and follow the portal’s actual acceptance result.

Use [Resize Image](/resize-image/) when width or height is the problem. Use the [image compressor](/image-compressor/) when the dimensions are acceptable but the file is too large. If both fail, crop or resize first, then compress the resulting image once. Repeatedly saving the same JPEG can introduce more visible artifacts.` },
      { id: 'format', title: 'Convert the image instead of renaming the extension', body: `Renaming a PNG or HEIC file to end in .jpg does not encode it as JPEG. A site may inspect the file contents rather than trusting the filename. Use our [Image Compressor](/image-compressor/) for standard JPEG optimization or [HEIC to JPG](/heic-to-jpg/) for supported iPhone photo files, then open the downloaded result.

JPEG does not preserve transparent pixels. If you convert a transparent signature or logo, inspect its background and edges. PNG is useful when transparency is required and permitted, but a portal that accepts only JPEG still needs a genuine JPEG output. The destination’s accepted format takes priority over a general recommendation to choose the smallest format.

Do not assume changing format will make a file smaller. A compact graphic may grow when converted, and JPEG cannot restore detail already missing from a blurry original. Compare the saved result rather than relying on a promised reduction percentage.` },
      { id: 'choose-limit', title: 'Choose the compressor for your stated upload limit', body: `Use the limit written on the form rather than guessing from the type of document. Our [50KB compressor](/compress-image-to-50kb/) handles strict allowances cleanly, alongside [50KB](/compress-image-to-50kb/), [100KB](/compress-image-to-100kb/), and [200KB](/compress-image-to-200kb/) tools cover other common size targets. These are preset workflows, not guarantees that a particular institution will accept a photo.

After downloading, inspect eyes, signature strokes, and small text at the intended viewing size. If they become blocky, return to the original. Check whether the required dimensions leave room for a smaller image without violating the rules. A technically small enough image is not useful if the reviewer cannot read it.

For a photo with an exact pixel requirement, [Resize Image](/resize-image/) prepares exact dimensions cleanly. Always compare against the current destination instructions before submission.` },
      { id: 'final-check', title: 'Verify the final download before retrying', body: `Open the downloaded file, not an older copy still selected in the upload control. Check its name, extension, actual size, orientation, and dimensions. Save a clearly named working copy so it is easy to distinguish from the original.

If the file passes those checks but upload still fails, confirm the page accepts your browser, that the application session has not expired, and that the connection is working. Retry with one file if the form supports only one attachment. A server error or expired session cannot be solved by compressing a photo further.

Keep the original until the application confirms submission. If the instructions request PDF instead of an image, read the [PDF upload size guide](/guides/pdf-file-size-limits/) before converting: putting a large image into a PDF does not automatically make it smaller.` },
    ],
    sources: [
      { name: 'MDN: file and Blob sizes are measured in bytes', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Blob/size' },
      { name: 'MDN: image formats and transparency', url: 'https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types' },
    ],
  },
  {
    slug: 'pdf-file-size-limits',
    title: 'PDF File Size Limits: How to Fix Failed Uploads',
    description: 'Learn how to fix PDF file size limits when document uploads fail. Compare scanned and text files, compress photos, and verify document legibility.',
    focusKeyword: 'pdf file size limits',
    answer: 'A PDF’s size depends on its contents. Scanned pages often need image recompression; rewriting PDF object streams alone may make little difference. Start from the source document when possible, then verify size, readability, and page order.',
    updated: '2026-12-16',
    tools: ['merge-pdf', 'compress-pdf', 'jpg-to-pdf'],
    sections: [
      { id: 'identify-pdf', title: 'Identify what makes the document large', body: `When dealing with strict **PDF file size limits**, identifying what makes the document large is the essential first step. Try selecting a sentence in your PDF viewer. If you can select individual words, the document may contain text objects. If selecting text is impossible and each page behaves like one picture, it may be a scan. Some PDFs contain both text and images, and an OCR layer can make scanned text selectable, so use this as a clue rather than a complete diagnosis.

Look for high-resolution photos, unnecessary pages, repeated scans, or attachments. A short document with detailed full-page images can be larger than a much longer text-only report. Page count alone is therefore a poor way to predict the final file size.

Keep the original document before trying any rewrite. If you have the word-processing or presentation source, exporting again with appropriate image settings usually gives more control than repeatedly processing an existing PDF.` },
      { id: 'compression-limits', title: 'Why a PDF compressor may not reach 200KB or 500KB', body: `Different PDF optimizers change different parts of a document. Structural optimization rewrites how PDF objects are stored. Image recompression changes embedded pictures. Removing pages changes the content itself. These operations are not interchangeable, and a small result cannot be promised without knowing the source.

The current [ZixTool PDF compressor](/compress-pdf/) saves the document with object streams through pdf-lib. That can reduce some structural overhead, but it does not implement a scan-resolution slider, image resampling, or an exact-byte search. A scanned PDF can remain almost the same size, and some files may grow after rewriting.

If the destination asks for a maximum of 200KB, verify the downloaded file rather than treating the compressor’s name as a guarantee. Do not pad a file to hit an exact number unless the receiving system specifically requires a minimum. A maximum normally means staying below the limit.` },
      { id: 'prepare-source', title: 'Prepare images before making a new PDF', body: `If your source is a set of photos, prepare copies at the resolution needed for legibility before assembling them. Crop unused borders, check orientation, and choose a level of compression that keeps fine text readable. Use the [image compressor](/image-compressor/) for JPEG or WebP preparation and [Resize Image](/resize-image/) when the source dimensions are unnecessarily large.

Create the document cleanly with [JPG to PDF](/jpg-to-pdf/). Inspect the output after conversion. A file-size limit applying to the complete PDF is different from a limit on each source image; several individually small photos can still exceed the combined allowance.

Export only the required page range from your source editor when reducing document weight. Do this only when the submission instructions permit it. Missing pages may make an application incomplete even if the smaller file uploads successfully.` },
      { id: 'preserve-document', title: 'Check document integrity after processing', body: `Open the final PDF and compare the page count with the source. Check the first and last page, any signatures, fine print, and diagrams. Zoom in far enough to detect missing strokes or unreadable labels, then return to normal viewing size to judge usability.

If you combined several documents with [Merge PDF](/merge-pdf/), confirm their order. Verify page orientation in your reader before finalizing. Page rotation and merging do not automatically improve scan quality or make text searchable.

Preserve electronically signed originals. Rewriting a document can affect signature validation, forms, annotations, or other features even when the visible pages appear unchanged. For an official submission, check the recipient’s requirements for signed documents instead of assuming a rewritten copy is equivalent.` },
      { id: 'upload-check', title: 'Separate a size problem from an upload problem', body: `Check that the destination accepts PDF and that you selected the newest saved copy. Read whether the stated size applies per attachment or to all attachments combined. If it displays bytes, compare that count directly; if it rounds to KB or MB, leave a margin below the maximum.

If a document is below the limit but still fails, read the full error. Password protection, an expired session, or an unsupported filename can require a different remedy. Do not remove document protection without permission from its owner. If the form instead requires an image attachment, follow the [image upload requirements checklist](/guides/image-upload-requirements/).

For a file that cannot become small enough while retaining required detail, ask the receiving organization whether it accepts multiple attachments or another submission channel. Destroying readability to satisfy a byte limit is not a successful conversion.` },
    ],
    sources: [
      { name: 'pdf-lib: document save options', url: 'https://pdf-lib.js.org/docs/api/interfaces/saveoptions' },
      { name: 'pdf-lib: supported document operations', url: 'https://pdf-lib.js.org/' },
    ],
  },
  {
    slug: 'restaurant-tipping-and-bill-splitting',
    title: 'How to Calculate Tip — 15%, 18%, 20% & Split Guide',
    description: 'Learn how to calculate tip fast using the 10% trick, pre-tax vs post-tax rules, and fair bill splitting—plus use our free instant tip calculator.',
    focusKeyword: 'how to calculate tip',
    answer: 'Calculate tips on the pre-tax food subtotal using standard percentages (15% standard, 18% good, 20% exceptional). For groups, check for auto-gratuity before adding a tip, and split total cost evenly unless alcohol or orders vary substantially.',
    updated: '2026-12-16',
    tools: ['tip-calculator', 'percentage-calculator', 'discount-calculator'],
    sections: [
      {
        id: 'pre-tax-standard',
        title: 'How to calculate tip accurately on the pre-tax subtotal',
        body: `Knowing **how to calculate tip** starts with choosing the right receipt figure so you treat service staff fairly without overpaying on sales tax. Standard etiquette rules established by hospitality associations and etiquette authorities advise tipping on the **pre-tax subtotal** of food and beverage services. Sales tax is an obligatory municipal or state levy assessed by the government, not hospitality work performed by your server.

Modern touchscreen point-of-sale terminals (such as Toast, Square, and Clover) frequently default their preset tip options ($18\%$, $20\%$, $25\%$) against the post-tax grand total. In metropolitan dining destinations where municipal sales taxes, hospitality fees, and liquor surcharges combine to exceed $10\%$, tipping on the post-tax sum increases your effective tip rate by an extra $2\%$ to $3\%$.

To verify your tip baseline, locate the itemized line labeled *Subtotal* or *Food & Beverage* on your paper check. Use our free [Tip Calculator](/tip-calculator/) to compute exact pre-tax gratuities, or turn to our [Percentage Calculator](/percentage-calculator/) when calculating promotional percentages or non-standard dining discounts.`
      },
      {
        id: 'standard-percentages',
        title: 'Standard gratuity benchmarks by dining setting',
        body: `Tipping expectations vary across service formats. While tipping remains voluntary in legal terms across North America, waitstaff in tipped occupations earn statutory sub-minimum base wages and rely on gratuities to earn a living wage:

1. **Sit-Down Table Service:** $15\%$ represents standard baseline service, $18\%$ indicates attentive, prompt dining care, and $20\%$ to $25\%$ rewards exceptional hospitality, complex table maintenance, or fine dining course pacing.
2. **Buffet Dining:** $10\%$ is customary when waitstaff clear plates, refill beverage carafes, and deliver bread baskets.
3. **Food Delivery Couriers:** $15\%$ to $20\%$ of the food subtotal, with a minimum tip of $3.00 to $5.00 for inclement weather, long distances, or high-floor apartment deliveries.
4. **Bartenders & Taprooms:** $1.00 to $2.00 per draft beer or glass of wine, and $2.00 to $3.00 (or $18\%$ to $20\%$ of the open tab) for handcrafted craft cocktails.
5. **Takeout & Counter Service:** Tipping on counter pickup orders is entirely optional. Leaving loose change or $5\%$ to $10\%$ for large, intricate party orders shows courteous appreciation to back-of-house staging crews.

If you are tracking promotional shopping savings or calculating coupon markdowns alongside your dining budget, our [Discount Calculator](/discount-calculator/) and full catalog of [online calculators](/calculators/) provide fast mathematical validation.`
      },
      {
        id: 'mental-math-methods',
        title: 'Fast mental math shortcuts to compute tips without a phone',
        body: `You do not need a smartphone or calculator app to determine exact restaurant gratuities at the table. Three simple mental arithmetic tricks make tipping quick:

- **The 10% Foundation Rule:** Shift the decimal point one position to the left. On an $84.00 dining check, 10% is immediately $8.40.
- **Doubling for 20% (Great Hospitality):** Multiply your 10% number by 2. For an $84.00 subtotal, $8.40 × 2 = $16.80.
- **Splitting the Difference for 15% (Standard Care):** Take your 10% baseline ($8.40), cut it in half ($4.20), and add both pieces together ($8.40 + $4.20 = $12.60).
- **The 18% Shortcut:** Calculate 20% first, then deduct approximately one-tenth of that figure (for $84.00, take $16.80 − $1.70 ≈ $15.10).

Our browser-based [tip calculator](/tip-calculator/) automates this arithmetic to the exact cent, with options to round totals up to the nearest whole dollar so cash settlements and digital peer-to-peer transfers remain clean.`
      },
      {
        id: 'group-splitting',
        title: 'Fair bill splitting rules: equal division vs itemized checks',
        body: `Splitting restaurant checks among group diners can create social awkwardness if expectations are not aligned early in the meal. Follow these practical etiquette guidelines:

- **Equal Per-Person Splits:** Dividing the grand total equally works best when all dining guests ordered meals of comparable value (such as family-style dining, shared tapas, or similar entrees). Entering your guest count into our [Tip Calculator](/tip-calculator/) splits both the meal subtotal and gratuity evenly in one click.
- **Itemized Splits for Unequal Tabs:** If one guest ordered multiple premium cocktails and expensive appetizers while another ordered a single salad and iced water, equal division forces light diners to subsidize heavy spenders. In these scenarios, ask the server for separate itemized checks at the start of service, or have each companion calculate their meal plus $20\%$ tip on their individual subtotal.
- **Rounding for Peer-to-Peer Transfers:** When paying via Venmo, Zelle, or Cash App, rounding per-person shares up to the nearest dollar avoids awkward cent transactions and leaves an extra dollar of appreciation for dining staff.

Explore our comprehensive [tools directory](/tools/) for additional productivity and math utilities.`
      },
      {
        id: 'auto-gratuity-service-charges',
        title: 'Examine receipts for auto-gratuity before leaving a tip',
        body: `One of the most frequent tipping mistakes is paying gratuity twice on large party tabs. Many restaurants automatically apply an **automatic gratuity** (typically $18\%$ or $20\%$, designated on the receipt as *Auto-Gratuity*, *Service Charge*, or *Large Party Fee*) on tables of 5, 6, or more guests.

Before writing a figure on the *Tip* or *Gratuity* line of your credit card slip, carefully inspect every line item above the total:
1. If an automatic gratuity is already included in the printed balance, adding an additional $20\%$ results in a $40\%$ total tip.
2. If service was truly outstanding and you wish to reward the team further, you can add a supplemental tip on the *Additional Tip* line, but doing so should be a conscious choice.
3. If an obligatory service fee is charged by the restaurant, check whether the receipt notes that service charges are retained by management rather than distributed to waitstaff. In jurisdictions where service charges do not go to servers, you may choose to leave a modest direct cash tip for your server.

For broader technical workflows, explore our [image upload guide](/guides/image-upload-requirements/), [PDF size guide](/guides/pdf-file-size-limits/), or [HEIC vs JPG conversion guide](/guides/heic-vs-jpg-apple-format-guide/).`
      }
    ],
    faqs: [
      {
        q: 'Should restaurant tips be calculated before or after sales tax?',
        a: 'Standard dining etiquette calculates 15% to 20% tips on the pre-tax food and drink subtotal rather than government sales taxes or municipal hospitality fees.'
      },
      {
        q: 'What is a standard sit-down restaurant tip percentage?',
        a: 'In the United States and Canada, 15% covers baseline table service, 18% marks good attentive service, and 20% or higher rewards exceptional hospitality.'
      },
      {
        q: 'How do you split an uneven dinner total fairly without losing a cent?',
        a: 'Divide the total evenly down to exact cents and allocate any remaining 1-cent remainder clearly across the first few guests rather than rounding everyone down.'
      }
    ],
    sources: [
      { name: 'Emily Post Institute: General Dining & Tipping Etiquette', url: 'https://emilypost.com/advice/general-tipping-guide' },
      { name: 'Cornell Center for Hospitality Research: Restaurant Tipping Analysis', url: 'https://www.hotelschool.cornell.edu/research/chr/' }
    ]
  }
];

export function getGuidesForTool(slug: string) {
  return searchGuides.filter(guide => guide.tools.includes(slug));
}
