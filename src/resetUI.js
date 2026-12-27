import { icon } from './icons.js'
import { btn } from './home.js'
import { backupFile } from './campaign.js'
import { downloadSave } from './saves.js'
import { hasLedger, adState } from './gameRewards.js'
import { resetProgress } from './resetProgress.js'

const errors = {
  pending: '有补给等待入账。请先返回巡航完成结算，再重置。',
  conflict: '其他窗口已更改进度。请先备份当前进度，刷新后重试。',
  storage: '本机存储不可用。请先备份当前进度，检查存储空间和权限。',
  recovery: '存档操作尚未完成。请先备份当前进度，重新打开游戏恢复存档。',
}
export function resetDialog(modal, story, fleet, rush, cancel, done) {
  let armed = false
  const archive = () => backupFile(story, fleet, rush.read())
  function review(message = '') {
    armed = false
    const backup = archive()
    const unreadable = [story, fleet].some((slot) => ['bad', 'newer'].includes(slot.status))
    const label = unreadable ? '先导出可读进度' : '先导出完整备份'
    modal(
      'rail',
      '存档管理',
      '重置本机存档？',
      `<header class="cxHero cxSignal"><small>${icon('train', 18)} 中央车站</small><strong>重新出发</strong></header>
       <div class="cxReset">
        <p>清除列车、乘客、物资、铁路行程、竞技与值守记录、旧线故事、纪念车票、急援最高分和本机自动备份。战斗表现与值守策略恢复默认。</p>
        <p>保留音量、电台、画质、更新与隐私偏好、广告发奖账本和已导出的文件。</p>
        ${unreadable ? '<p role="alert">本机有无法读取的存档。它无法导出，重置也会将其删除。</p>' : ''}
        ${message ? `<p role="alert">${message}</p>` : ''}
        ${backup ? btn('reset-backup', label, 'exportFile', 'secondary') : '<p>当前没有可导出的有效进度。</p>'}
       </div>`,
      btn('reset-cancel', '取消', 'back', 'secondary') +
        (message ? '' : btn('reset-next', '继续重置', 'arrow', 'secondary')),
      'reset',
    )
  }
  function confirm() {
    armed = false
    modal(
      'rail',
      '存档管理',
      '确认清除全部进度？',
      `<div class="cxReset">
        <p>新列车将从中央车站开始。重置后只能通过之前导出的文件恢复进度。</p>
        <button data-ui="reset-ack" aria-pressed="false"><i>${icon('check', 18)}</i>我知道此操作无法撤销</button>
       </div>`,
      btn('reset-cancel', '保留存档', 'back', 'secondary') +
        '<button class="secondary" data-ui="reset-confirm" disabled>确认重置</button>',
      'reset',
    )
  }
  review()
  return (command) => {
    if (command === 'cancel') return cancel()
    if (command === 'backup') {
      const raw = archive()
      if (raw) return downloadSave({ game: 'rail.backup', serialize: () => raw })
      return
    }
    if (command === 'next') return confirm()
    const check = document.querySelector('#sheet [data-ui="reset-ack"]')
    if (!check) return
    if (command === 'ack') {
      armed = !armed
      check.setAttribute('aria-pressed', String(armed))
      document.querySelector('#sheet [data-ui="reset-confirm"]').disabled = !armed
    } else if (command === 'confirm' && armed) {
      armed = false
      const ad = hasLedger && adState()
      if (hasLedger && (ad.v !== 1 || ad.state === 'storage'))
        return review('暂时无法核对补给账本，请重新打开游戏后再试。')
      const result = resetProgress(story, fleet, rush, ad && (ad.hold || ad.book?.pending))
      if (result === 'ok') done()
      else review(errors[result])
    }
  }
}
