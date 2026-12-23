# Bibliotecas de terceiros (cópias locais)

Ficam dentro do projeto para o ISCA funcionar sem internet e para nenhum site externo poder trocar o código.
O arquivo `CHECKSUMS.sha384` guarda a impressão digital de cada arquivo; a automação do GitHub confere em todo envio.

| Arquivo | Origem | Licença |
|---|---|---|
| lucide.min.js | lucide@0.460.0 (unpkg) | ISC |
| jsQR.min.js | jsqr@1.4.0 | Apache-2.0 |
| jspdf.umd.min.js | jspdf 4.2.1 (registro npm, `dist/jspdf.umd.min.js`, integridade sha512 conferida) | MIT (`jspdf.LICENSE.txt`) |
| tesseract/ | tesseract.js 5.1.1 + tesseract.js-core 5.1.1 | Apache-2.0 |
| tesseract/lang/ | @tesseract.js-data por/eng 4.0.0_best_int (modelos LSTM "best" quantizados) | Apache-2.0 |
| fonts/ | @fontsource/inter e @fontsource/jetbrains-mono 5.1.0 | SIL OFL 1.1 |
