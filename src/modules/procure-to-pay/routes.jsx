/**
 * @file Route registry for Procure to Pay.
 */
import ItemCreate from '../inventory/item/pages/ItemCreate'
import ItemEdit from '../inventory/item/pages/ItemEdit'
import ItemList from '../inventory/item/pages/ItemList'
import ItemView from '../inventory/item/pages/ItemView'

export const procureToPayRoutes = [
  {
    path: 'procure-to-pay/procurement-settings/item',
    element: <ItemList />,
  },
  {
    path: 'procure-to-pay/procurement-settings/item/create',
    element: <ItemCreate />,
  },
  {
    path: 'procure-to-pay/procurement-settings/item/:itemId/view',
    element: <ItemView />,
  },
  {
    path: 'procure-to-pay/procurement-settings/item/:itemId/edit',
    element: <ItemEdit />,
  },
]
