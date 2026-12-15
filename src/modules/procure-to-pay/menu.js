/** @file Sidebar menu configuration for the top-level Procure to Pay module. */
export const procureToPayMenu = [
  {
    label: 'Procure to Pay (P2P)',
    key: 'procure-to-pay',
    children: [
      {
        label: 'Purchase Requisition',
        key: 'purchase-requisition',
        path: '/procure-to-pay/purchase-requisition',
      },
      {
        label: 'Purchase Order',
        key: 'purchase-order',
        path: '/procure-to-pay/purchase-order',
      },
      {
        label: 'Purchase CS',
        key: 'purchase-cs',
        path: '/procure-to-pay/purchase-cs',
      },
      {
        label: 'Material Received',
        key: 'material-received',
        path: '/procure-to-pay/material-received',
      },
      {
        label: 'Pending MRR for Asset',
        key: 'pending-mrr-for-asset',
        path: '/procure-to-pay/pending-mrr-for-asset',
      },
      {
        label: 'Procurement Settings',
        key: 'procurement-settings',
        children: [
          {
            label: 'PO Terms & Conditions',
            key: 'purchase-order-terms-cond',
            path: '/procure-to-pay/purchase-order-terms-cond',
          },
        ],
      },
    ],
  },
]
