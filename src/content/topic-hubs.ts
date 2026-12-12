export const topicHubs = [
  {
    slug: 'image-compression-tools',
    title: 'Image Compression Tools and File Size Guide',
    description:
      'Compare image compression tools for 50KB, 100KB, and 200KB upload limits, and learn how compression quality and pixel dimensions affect web and form uploads.',
    intro:
      'Choose an image compressor based on the upload limit you need to meet. A size limit describes the number of bytes in the file; it does not specify its width, height, or visual quality.',
    sections: [
      {
        title: 'Choose a target file size',
        text: 'When a form specifies a maximum, choose the closest target below that limit. The 50 KB tool suits restrictive signature and portrait forms; 100 KB and 200 KB targets give photographs more room for crisp facial detail. A maximum is not the same as a required size: verify whether the receiving portal specifies a minimum too.',
      },
      {
        title: 'Balance image quality and dimensions',
        text: 'Compression and resizing solve different problems. If a portal specifies both pixels and bytes, first adjust pixel dimensions with Resize Image, then compress the resulting file cleanly and inspect both requirements.',
      },
      {
        title: 'Check the finished file',
        text: 'Confirm the output format, byte count, and pixel dimensions before uploading. JPEG suits continuous-tone photographs cleanly across web forms.',
      },
    ],
    tools: [
      'image-compressor',
      'compress-image-to-50kb',
      'compress-image-to-100kb',
      'compress-image-to-200kb',
      'resize-image',
    ],
    guide: 'image-upload-requirements',
    faqs: [
      {
        q: 'Which KB target should I pick for government or job portals?',
        a: 'Pick a preset slightly below the portal maximum so file-system rounding never blocks your upload. Use 50 KB for signature or small ID forms, and 100 KB to 200 KB for full portrait photos.',
      },
      {
        q: 'Does shrinking an image below 50 KB change pixel dimensions?',
        a: 'Our target-size engine adjusts JPEG/WebP quality first while keeping original pixel dimensions intact, scaling dimensions only when minimum quality still exceeds your KB cap.',
      },
      {
        q: 'Are compressed photos uploaded to a cloud server?',
        a: 'No. Every JPEG, PNG, and WebP resize or binary-search byte compression pass runs directly inside your browser canvas memory.',
      },
    ],
  },
];
