/**
 * @file Route registry for Procure to Pay.
 */
import PurchaseReqCreate from './purchase-requisition/pages/PurchaseReqCreate'
import PurchaseReqEdit from './purchase-requisition/pages/PurchaseReqEdit'
import PurchaseReqList from './purchase-requisition/pages/PurchaseReqList'
import PurchaseReqView from './purchase-requisition/pages/PurchaseReqView'

export const procureToPayRoutes = [
  {
    path: 'procure-to-pay/purchase-requisition',
    element: <PurchaseReqList />,
  },
  {
    path: 'procure-to-pay/purchase-requisition/create',
    element: <PurchaseReqCreate />,
  },
  {
    path: 'procure-to-pay/purchase-requisition/:id/view',
    element: <PurchaseReqView />,
  },
  {
    path: 'procure-to-pay/purchase-requisition/:id/edit',
    element: <PurchaseReqEdit />,
  },
]
