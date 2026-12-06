import json,os,base64,urllib.request,subprocess,wave,sys
import numpy as np
W='/tmp/w/';os.chdir(W);os.makedirs('voz',exist_ok=True)
KEY=os.environ['AI_GATEWAY_API_KEY'];VOICES=json.loads(os.environ['VOICES'])
INS="Habla en español de México, con acento mexicano natural. Narrador masculino cálido y cercano."
g=json.load(open('guion.json'));D={}
for k,t in g:
    MODEL,VOICE=VOICES[k]
    body={'text':t,'voice':VOICE,'outputFormat':'mp3','language':'es'}
    if MODEL.startswith('openai'):body['instructions']=INS
    req=urllib.request.Request('https://ai-gateway.vercel.sh/v4/ai/speech-model',data=json.dumps(body).encode(),headers={'Authorization':'Bearer '+KEY,'ai-gateway-protocol-version':'0.0.1','ai-speech-model-specification-version':'4','ai-model-id':MODEL,'Content-Type':'application/json'})
    if os.path.exists(f'voz/{k}.wav'):
        w=wave.open(f'voz/{k}.wav');D[k]=round(w.getnframes()/w.getframerate(),3);print(k,D[k],'(ya estaba)',flush=True);continue
    import time
    for intento in range(10):
        try:
            with urllib.request.urlopen(req,timeout=180) as r:d=json.load(r)
            break
        except urllib.error.HTTPError as e:
            if e.code!=429: raise
            print(k,'limite por minuto, espero 20 s',flush=True);time.sleep(20)
    open(f'voz/{k}.mp3','wb').write(base64.b64decode(d['audio']))
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'voz/{k}.mp3','-af','silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse','-ac','1','-ar','44100',f'voz/{k}.wav'],check=True)
    w=wave.open(f'voz/{k}.wav');D[k]=round(w.getnframes()/w.getframerate(),3);print(k,D[k],flush=True)
json.dump(D,open('dur.json','w'))
PAD={'s1':1.0,'s10':3.2};VOFF=0.3;SR=44100;order=[f's{i}' for i in range(1,11)]
total=sum(round(D[k]+PAD.get(k,0.6),3) for k in order);print('total',total,flush=True)
out=np.zeros(int(total*SR)+SR);t=0
for k in order:
    w=wave.open(f'voz/{k}.wav');x=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(float)
    i=int((t+VOFF)*SR);out[i:i+len(x)]+=x;t+=round(D[k]+PAD.get(k,0.6),3)
w=wave.open('narracion.wav','w');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes(np.clip(out,-32767,32767).astype(np.int16).tobytes());w.close()
subprocess.run(['python3','musica.py',str(round(total+1,1))],check=True)
subprocess.run(['python3','render.py','all'],check=True)
open('lista.txt','w').write(''.join(f"file 'esc/{k}.mp4'\n" for k in order))
subprocess.run('ffmpeg -y -loglevel error -f concat -safe 0 -i lista.txt -c copy video_mudo.mp4',shell=True,check=True)
subprocess.run('ffmpeg -y -loglevel error -i narracion.wav -i musica.wav -filter_complex "[0:a]highpass=f=60,acompressor=threshold=-20dB:ratio=2.5:attack=5:release=80,volume=1.4,asplit=2[voz][sc];[1:a]volume=0.5[mus];[mus][sc]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[md];[voz][md]amix=inputs=2:normalize=0:duration=longest,loudnorm=I=-15:TP=-1.5:LRA=11[a]" -map "[a]" -ac 2 -ar 44100 -c:a aac -b:a 160k audio.m4a',shell=True,check=True)
subprocess.run('ffmpeg -y -loglevel error -i video_mudo.mp4 -i audio.m4a -map 0:v -map 1:a -c:v copy -c:a copy -shortest -movflags +faststart /tmp/v/buga-pitch.mp4',shell=True,check=True)
h='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><title>Pitch Buga</title><body style="font-family:sans-serif;max-width:480px;margin:16px auto;padding:0 12px;text-align:center"><h2>Pitch de Buga para negocios</h2><video src="buga-pitch.mp4" controls playsinline style="width:100%;border-radius:12px"></video><p><a href="buga-pitch.mp4" download="Buga - pitch para negocios.mp4" style="display:inline-block;background:#f43868;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:bold">Descargar video</a></p></body>'
open('/tmp/v/video.html','w').write(h);print('FINAL OK',flush=True)
