"""Assemble only the public sample and reusable new takes from the build directory.

Usage: python3 preview/pack.py [destination]
"""
import sys, hashlib, json, shutil
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from pathlib import Path

root=Path(__file__).resolve().parent
out=root/'out'
target=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root/'showcase'
target.mkdir(parents=True,exist_ok=True)

def bundle(name,items):
    with ZipFile(target/name,'w') as archive:
        for filename,content in items:
            info=ZipInfo(filename)
            info.external_attr=0o100644<<16
            data=content.read_bytes() if isinstance(content,Path) else content.encode('utf-8-sig')
            archive.writestr(info,data,compress_type=ZIP_DEFLATED,compresslevel=9)

def check_text():
    return """末日列车 · 星火号试车场
HonmaMeike Studio

解压后在支持 WebGL 2 的现代浏览器中打开 Spark.html。
轻触「鸣笛」允许播放音频。耳机音量建议先调低。
拖动看车头，双指或滚轮缩放。点镜头键依次看侧面、主炮和动轮。
顶栏可分别比较原版与改装车头、原版与新版音效。
音效台内可指定一个本机短音效替换新版音效试用。只在当前页面使用，刷新后还原。
「拦截挑战」限时 45 秒。点敌机射击，金色装甲需命中两次，出现红色预警后冲刺闪避。
键盘可用 H 鸣笛、W 切换速度或冲刺、空格开火、C 切换镜头、V 隐藏界面、M 静音。
此样片独立运行，不读取或写入正式版存档。请勿用它覆盖原版游戏。
"""

def pack_page():
    html=out/'Spark.html'
    raw=html.read_bytes()
    if b'window.lab' in raw or b'SINGLE_STEP' in raw or b'@@SCRIPT@@' in raw:
        raise ValueError('Unexpected debug or incomplete build')
    bundle('Spark-offline.zip',[('Spark.html',html),('README.txt',check_text())])

def pack_sound():
    timings=json.loads((root/'sound/cues.json').read_text())['timing']
    names=[key.split('/')[1] for key in timings if key.startswith('new/')]
    if len(names)!=16: raise ValueError('Incomplete bank')
    text="""末日列车 · 星火号
HonmaMeike Studio

16 个独立的立体声效果音，44.1 kHz / 16-bit PCM。无音乐。
horn 汽笛
rail 轮轨，4 秒循环
air 风声，4.5 秒循环
boost 增压
brake 制动
wind 电磁炮蓄能
launch 电磁炮发射
impact0 / impact1 / impact2 命中，三种变化
destroy 击破
hurt 列车受击
tick 切换
warning 来袭预警
lock 锁定
reload 装填闭锁

主炮从蓄能开始，0.34 秒后发射，0.63 秒时命中。循环不含音库间隔。
"""
    bundle('Spark-FX.zip',[(name+'.wav',out/'wave'/('new-'+name+'.wav')) for name in names]+[('README.txt',text)])
    shutil.copyfile(out/'Spark-AB.mp3',target/'Spark-AB.mp3')

def checksums():
    items=[f for f in target.iterdir() if f.suffix.lower() in ('.zip','.mp4','.mp3','.png','.jpg','.blend','.html','.glb')]
    lines=[hashlib.sha256(f.read_bytes()).hexdigest()+'  '+f.name for f in sorted(items)]
    (target/'SHA256SUMS.txt').write_text('\n'.join(lines)+'\n',encoding='utf-8')
    print('Verified outputs:',len(lines))

if __name__=='__main__':
    pack_page()
    pack_sound()
    checksums()
