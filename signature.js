let signaturePad = null;

window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("sigCanvas");
  signaturePad = new SignaturePad(canvas, {
    backgroundColor: "rgba(255,255,255,0)"
  });

  document.getElementById("clearSigBtn").addEventListener("click", () => {
    signaturePad.clear();
  });
});
