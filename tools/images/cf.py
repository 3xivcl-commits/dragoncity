import json,subprocess,sys,base64,concurrent.futures as F
sys.path.insert(0,'/tmp/claude-0/s/004426156657/scratchpad')
from gen import J,STYLE,D
U='https://api.cloudflare.com/client/v4/accounts/'+__import__('os').environ['CF_ACCOUNT_ID']+'/ai/run/@cf/black-forest-labs/flux-2-klein-4b'
def one(k,prompt,seed=7,w=1024,h=1024,out=None):
    r=subprocess.run(['curl','-s','-m','80',U,'--form-string','prompt='+prompt,'--form-string',f'width={w}','--form-string',f'height={h}','--form-string',f'seed={seed}'],capture_output=True).stdout
    try: open(out or D+k+'.png','wb').write(base64.b64decode(json.loads(r)['result']['image']));return k,'ok'
    except Exception: return k,r[:400]
if __name__=='__main__':
    with F.ThreadPoolExecutor(3) as x:
        for r in x.map(lambda k:one(k,STYLE%J[k][0]+J[k][1]),J):print(*r)
    from PIL import Image
    S=Image.new('RGB',(1800,600))
    for i,k in enumerate(J):
        a=Image.open(D+k+'.png').convert('RGB');print(k,a.size,a.getpixel((5,5)));S.paste(a.resize((600,600)),(i*600,0))
    S.save(D+'t.png')
