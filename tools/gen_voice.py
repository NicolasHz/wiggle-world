"""Pre-renders every spoken line (src/data.js allLines) with Kokoro TTS (Apache-2.0).
Setup: pip install kokoro-onnx soundfile; download kokoro-v1.0.int8.onnx + voices-v1.0.bin from
https://github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0) into tools/models/. Needs ffmpeg."""
import json, hashlib, os, subprocess, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
lines=json.loads(subprocess.check_output(['node','-e',"process.stdout.write(JSON.stringify(require('./src/data.js').allLines()))"]))
os.makedirs('assets/voice',exist_ok=True)
k=Kokoro('tools/models/kokoro-v1.0.int8.onnx','tools/models/voices-v1.0.bin')
def key(t): return hashlib.md5(t.encode()).hexdigest()[:12]
todo=[t for t in lines if not os.path.exists(f'assets/voice/{key(t)}.mp3')]
print('todo',len(todo),flush=True)
for i,t in enumerate(todo):
    a,sr=k.create(t,voice='af_heart',speed=0.9,lang='en-us')
    a=np.asarray(a,dtype=np.float32)
    idx=np.where(np.abs(a)>0.01)[0]
    if len(idx): a=a[max(0,idx[0]-600):min(len(a),idx[-1]+2400)]
    peak=np.max(np.abs(a)) or 1; a=a/peak*0.89
    sf.write('/tmp/ww.wav',a,sr)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/ww.wav','-ac','1','-ar','24000','-b:a','40k',f'assets/voice/{key(t)}.mp3'],check=True)
    if i%25==0: print(i,t,flush=True)
print('done',flush=True)
