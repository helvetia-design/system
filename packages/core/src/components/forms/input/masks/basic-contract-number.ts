import { stripLeadingZero } from '../input.mask'
import { InputMask } from '../input.interfaces'
import { OfferNumber } from './offer-number'

export class BasicContractNumber extends OfferNumber {
  override name: InputMask = 'basic-contract-number'

  protected override normalize(value: string): string {
    return stripLeadingZero(super.normalize(value))
  }
}
