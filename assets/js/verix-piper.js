/* Voz Piper (pt_BR "faber", dados CC0) para o Verix IA.
   Roda num Worker: a biblioteca de fora não enxerga a página nem a memória do chat.
   O texto é transformado em áudio no próprio aparelho; só os arquivos da voz são baixados. */
import * as tts from 'https://cdn.jsdelivr.net/npm/@mintplex-labs/piper-tts-web@1.0.4/+esm';

const VOZ = 'pt_BR-faber-medium';

self.onmessage = async (e) => {
  const { id, texto } = e.data;
  try {
    const wav = await tts.predict({ text: texto, voiceId: VOZ }, (p) => {
      if (p && p.total && /\.onnx$/.test(p.url)) self.postMessage({ id, parte: Math.round(p.loaded * 100 / p.total) });
    });
    const audio = await wav.arrayBuffer();
    self.postMessage({ id, audio }, [audio]);
  } catch (erro) {
    self.postMessage({ id, erro: String(erro && erro.message || erro) });
  }
};
