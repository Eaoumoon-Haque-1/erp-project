/**
 * @file Route registry for Procure to Pay.
 */
import MaterialRcvCreate from './material-received/pages/MaterialRcvCreate'
import MaterialRcvEdit from './material-received/pages/MaterialRcvEdit'
import MaterialRcvList from './material-received/pages/MaterialRcvList'
import MaterialRcvView from './material-received/pages/MaterialRcvView'
import PendingMrrAssetList from './material-received/pages/PendingMrrAssetList'
import PoTermsCondBulkCreate from './purchase-order-terms-cond/pages/PoTermsCondBulkCreate'
import PoTermsCondCreate from './purchase-order-terms-cond/pages/PoTermsCondCreate'
import PoTermsCondEdit from './purchase-order-terms-cond/pages/PoTermsCondEdit'
import PoTermsCondList from './purchase-order-terms-cond/pages/PoTermsCondList'
import PoTermsCondView from './purchase-order-terms-cond/pages/PoTermsCondView'
import PurchaseCsCreate from './purchase-cs/pages/PurchaseCsCreate'
import PurchaseCsEdit from './purchase-cs/pages/PurchaseCsEdit'
import PurchaseCsList from './purchase-cs/pages/PurchaseCsList'
import PurchaseCsView from './purchase-cs/pages/PurchaseCsView'
import PurchaseOrderCreate from './purchase-order/pages/PurchaseOrderCreate'
import PurchaseOrderEdit from './purchase-order/pages/PurchaseOrderEdit'
import PurchaseOrderList from './purchase-order/pages/PurchaseOrderList'
import PurchaseOrderView from './purchase-order/pages/PurchaseOrderView'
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
  {
    path: 'procure-to-pay/purchase-order',
    element: <PurchaseOrderList />,
  },
  {
    path: 'procure-to-pay/purchase-order/create',
    element: <PurchaseOrderCreate />,
  },
  {
    path: 'procure-to-pay/purchase-order/:id/view',
    element: <PurchaseOrderView />,
  },
  {
    path: 'procure-to-pay/purchase-order/:id/edit',
    element: <PurchaseOrderEdit />,
  },
  {
    path: 'procure-to-pay/purchase-cs',
    element: <PurchaseCsList />,
  },
  {
    path: 'procure-to-pay/purchase-cs/create',
    element: <PurchaseCsCreate />,
  },
  {
    path: 'procure-to-pay/purchase-cs/:id/view',
    element: <PurchaseCsView />,
  },
  {
    path: 'procure-to-pay/purchase-cs/:id/edit',
    element: <PurchaseCsEdit />,
  },
  {
    path: 'procure-to-pay/material-received',
    element: <MaterialRcvList />,
  },
  {
    path: 'procure-to-pay/material-received/create',
    element: <MaterialRcvCreate />,
  },
  {
    path: 'procure-to-pay/material-received/:id/view',
    element: <MaterialRcvView />,
  },
  {
    path: 'procure-to-pay/material-received/:id/edit',
    element: <MaterialRcvEdit />,
  },
  {
    path: 'procure-to-pay/pending-mrr-for-asset',
    element: <PendingMrrAssetList />,
  },
  {
    path: 'procure-to-pay/purchase-order-terms-cond',
    element: <PoTermsCondList />,
  },
  {
    path: 'procure-to-pay/purchase-order-terms-cond/create',
    element: <PoTermsCondCreate />,
  },
  {
    path: 'procure-to-pay/purchase-order-terms-cond/bulk-create',
    element: <PoTermsCondBulkCreate />,
  },
  {
    path: 'procure-to-pay/purchase-order-terms-cond/:id/view',
    element: <PoTermsCondView />,
  },
  {
    path: 'procure-to-pay/purchase-order-terms-cond/:id/edit',
    element: <PoTermsCondEdit />,
  },
]
