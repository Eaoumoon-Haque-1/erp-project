/**
 * @file Route definitions for the Item module.
 */
import ItemSpecificationCreate from './item-specification/pages/ItemSpecificationCreate'
import ItemSpecificationEdit from './item-specification/pages/ItemSpecificationEdit'
import ItemSpecificationList from './item-specification/pages/ItemSpecificationList'
import ItemSpecificationView from './item-specification/pages/ItemSpecificationView'
import ItemMasterCreate from './item-master/pages/ItemMasterCreate'
import ItemMasterEdit from './item-master/pages/ItemMasterEdit'
import ItemMasterList from './item-master/pages/ItemMasterList'
import ItemMasterView from './item-master/pages/ItemMasterView'

export const itemRoutes = [
  {
    path: 'item/item-specification',
    element: <ItemSpecificationList />,
  },
  {
    path: 'item/item-specification/create',
    element: <ItemSpecificationCreate />,
  },
  {
    path: 'item/item-specification/:id/edit',
    element: <ItemSpecificationEdit />,
  },
  {
    path: 'item/item-specification/:id/view',
    element: <ItemSpecificationView />,
  },
  {
    path: 'item/item-master',
    element: <ItemMasterList />,
  },
  {
    path: 'item/item-master/create',
    element: <ItemMasterCreate />,
  },
  {
    path: 'item/item-master/:id/edit',
    element: <ItemMasterEdit />,
  },
  {
    path: 'item/item-master/:id/view',
    element: <ItemMasterView />,
  },
]
