import { defineLines, type LineId } from '../../core/index.ts'

export const lines = defineLines('gingerbread-bakery', {
  more: 'Room for another button?',
  give: 'All ready? Pop it on the plate.',
  thanks: 'Thank you. That looks tasty.',
  spare: 'Thank you. The spare is for Pip.',
  spares: 'Thank you. The spares are for Pip.',
  party: 'Biscuits for everyone.',
  goodbye: 'All done. Shall we find a real biscuit?',
})

const orders = defineLines('gingerbread-bakery', {
  please1: 'One button, please.',
  please2: 'Two buttons, please.',
  please3: 'Three buttons, please.',
  please4: 'Four buttons, please.',
  please5: 'Five buttons, please.',
  please6: 'Six buttons, please.',
  please7: 'Seven buttons, please.',
  please8: 'Eight buttons, please.',
  please9: 'Nine buttons, please.',
  please10: 'Ten buttons, please.',
})
const inOrder = Object.values(orders)

/** What a visitor asks for, 1 to 10. */
export const orderLine = (target: number): LineId => inOrder[target - 1] ?? orders.please1
