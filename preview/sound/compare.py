"""A/B audition. Same speed, time line, cue gains and master trim for both banks."""
from forge import WAV,TEMP,SR,wavfile,signal,np,subprocess
def side(which):
    whole=np.zeros((int(9.7*SR),2))
    def play(key,at,level):
        src=wavfile.read(WAV/(which+'-'+key+'.wav'))[1]/32768
        i=int(at*SR)
        x=whole[i:i+len(src)]
        x+=src[:len(x)]*level
    play('horn',.055,.83)
    for i in [1.18,5.18,9.18]:
        play('rail',i,.293)
    play('boost',2.77,.645)
    for at in [4.21,6.69]:
        play('wind',at,.74)
        play('launch',at+.34,1.182)
        play('impact0',at+.63,.792)
        play('reload',at+1.41,.515)
    play('destroy',7.42,.9)
    play('brake',8.013,.38)
    whole[-SR:]*=np.linspace(1,0,SR)[:,None]
    return whole
if __name__=='__main__':
    both=np.vstack([side('old'),np.zeros((round(.3*SR),2)),side('new')])
    data=np.tanh(both*1.31)*.848
    wavfile.write(TEMP/'ab.wav',SR,(data*32767).astype('<i2'))
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(TEMP/'ab.wav'),'-codec:a','libmp3lame',
                    '-b:a','224k',str(TEMP/'Spark-AB.mp3')],check=True)
