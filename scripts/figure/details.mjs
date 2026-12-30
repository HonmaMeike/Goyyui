import { coastDetails } from './detailCoast.mjs'
import { snowDetails } from './detailSnow.mjs'
import { forgeDetails } from './detailForge.mjs'
import { meadowDetails } from './detailMeadow.mjs'
import { airDetails } from './detailAir.mjs'
import { duneDetails } from './detailDune.mjs'
import { stageDetails } from './detailStage.mjs'
import { circuitDetails } from './detailCircuit.mjs'
import { eveDetails, teaMaster } from './detailEve.mjs'
import { detailRig } from './finery.mjs'
import { regalia } from './brocade.mjs'
import { toolCases } from './toolCases.mjs'
import { surveyPacks } from './surveyPacks.mjs'
import { livery } from './insignia.mjs'
import { expedition } from './expedition.mjs'
import { stationDetails } from './detailStation.mjs'

const details = {
  ...eveDetails,
  ...circuitDetails,
  ...stageDetails,
  ...duneDetails,
  ...airDetails,
  ...meadowDetails,
  ...forgeDetails,
  ...snowDetails,
  ...coastDetails,
  ...stationDetails,
}
export function finishing(body, head, id) {
  if (id === 75) teaMaster(head)
  if ([74, 75, 78, 79].includes(id)) return regalia(body, id)
  const build = details[id]
  if (!build) throw Error('Unfitted crew member ' + id)
  build(detailRig(body, head))
  livery(body, id)
  expedition[id]?.(body)
  toolCases[id]?.(body)
  surveyPacks[id]?.(body)
}
