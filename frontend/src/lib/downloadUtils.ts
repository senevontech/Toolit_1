/* =================================
   ✅ SINGLE FILE DOWNLOAD
================================= */
export const downloadFile = (
  file: Blob | File,
  filename?: string
) => {
  try {
    const blob =
      file instanceof Blob ? file : new Blob([file]);

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download =
      filename ||
      (file instanceof File ? file.name : "download");

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  } catch (error) {
    console.error("Download failed:", error);
  }
};

/* =================================
   ✅ DOWNLOAD MULTIPLE FILES
   (ZIP when more than one)
================================= */
export const downloadAllFiles = (
  files: (Blob | File)[]
) => {
  if (!files || files.length === 0) return;

  // More than one file: bundle into a single ZIP (browsers block many sequential downloads).
  if (files.length > 1) {
    void downloadAsZip(files);
    return;
  }

  downloadFile(files[0], files[0] instanceof File ? files[0].name : "file-1");
};

/* =================================
   ✅ DOWNLOAD AS ZIP
================================= */
export const downloadAsZip = async (
  files: (Blob | File)[],
  zipName = "toolmitra-files.zip"
) => {
  if (!files || files.length === 0) return;
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  const used = new Map<string, number>();

  files.forEach((file, index) => {
    let name = file instanceof File && file.name ? file.name : `file-${index + 1}`;
    const count = used.get(name) ?? 0;
    used.set(name, count + 1);
    if (count > 0) {
      const dot = name.lastIndexOf(".");
      name = dot > 0 ? `${name.slice(0, dot)} (${count})${name.slice(dot)}` : `${name} (${count})`;
    }
    zip.file(name, file);
  });

  const blob = await zip.generateAsync({ type: "blob" });
  downloadFile(blob, zipName);
};
