/** @file Route registry for the Asset module. Keep paths synchronized with menu.js. */
import AssetGroupCreate from './asset-group/pages/AssetGroupCreate'
import AssetGroupEdit from './asset-group/pages/AssetGroupEdit'
import AssetGroupList from './asset-group/pages/AssetGroupList'
import AssetGroupView from './asset-group/pages/AssetGroupView'
import AssetAssignEmployeeCreate from './asset-assign-employee/pages/AssetAssignEmployeeCreate'
import AssetAssignEmployeeEdit from './asset-assign-employee/pages/AssetAssignEmployeeEdit'
import AssetAssignEmployeeList from './asset-assign-employee/pages/AssetAssignEmployeeList'
import AssetAssignEmployeeView from './asset-assign-employee/pages/AssetAssignEmployeeView'
import AssetAuditCreate from './asset-audit/pages/AssetAuditCreate'
import AssetAuditEdit from './asset-audit/pages/AssetAuditEdit'
import AssetAuditList from './asset-audit/pages/AssetAuditList'
import AssetAuditView from './asset-audit/pages/AssetAuditView'
import AssetDisposalCreate from './asset-disposal-retirement/pages/AssetDisposalCreate'
import AssetDisposalEdit from './asset-disposal-retirement/pages/AssetDisposalEdit'
import AssetDisposalList from './asset-disposal-retirement/pages/AssetDisposalList'
import AssetDisposalView from './asset-disposal-retirement/pages/AssetDisposalView'
import AssetReturnEmployeeCreate from './asset-return-employee/pages/AssetReturnEmployeeCreate'
import AssetReturnEmployeeEdit from './asset-return-employee/pages/AssetReturnEmployeeEdit'
import AssetReturnEmployeeList from './asset-return-employee/pages/AssetReturnEmployeeList'
import AssetReturnEmployeeView from './asset-return-employee/pages/AssetReturnEmployeeView'
import AssetRepairCreate from './asset-repair/pages/AssetRepairCreate'
import AssetRepairEdit from './asset-repair/pages/AssetRepairEdit'
import AssetRepairList from './asset-repair/pages/AssetRepairList'
import AssetRepairView from './asset-repair/pages/AssetRepairView'
import AssetTransferCreate from './asset-transfer/pages/AssetTransferCreate'
import AssetTransferEdit from './asset-transfer/pages/AssetTransferEdit'
import AssetTransferList from './asset-transfer/pages/AssetTransferList'
import AssetTransferView from './asset-transfer/pages/AssetTransferView'
import AssetItemInformationCreate from './asset-item-information/pages/AssetItemInformationCreate'
import AssetItemInformationEdit from './asset-item-information/pages/AssetItemInformationEdit'
import AssetItemInformationList from './asset-item-information/pages/AssetItemInformationList'
import AssetItemInformationView from './asset-item-information/pages/AssetItemInformationView'
import AssetReceiveRegisterCreate from './asset-receive-register/pages/AssetReceiveRegisterCreate'
import AssetReceiveRegisterEdit from './asset-receive-register/pages/AssetReceiveRegisterEdit'
import AssetReceiveRegisterList from './asset-receive-register/pages/AssetReceiveRegisterList'
import AssetBookRegisterCreate from './asset-book-register/pages/AssetBookRegisterCreate'
import AssetBookRegisterEdit from './asset-book-register/pages/AssetBookRegisterEdit'
import AssetBookRegisterList from './asset-book-register/pages/AssetBookRegisterList'
import AssetBookRegisterView from './asset-book-register/pages/AssetBookRegisterView'
import AssetMovementCreate from './asset-movement/pages/AssetMovementCreate'
import AssetMovementEdit from './asset-movement/pages/AssetMovementEdit'
import AssetMovementList from './asset-movement/pages/AssetMovementList'
import AssetMovementView from './asset-movement/pages/AssetMovementView'
import AssetLookupTypeCreate from './asset-lookup-type/pages/AssetLookupTypeCreate'
import AssetLookupTypeEdit from './asset-lookup-type/pages/AssetLookupTypeEdit'
import AssetLookupTypeList from './asset-lookup-type/pages/AssetLookupTypeList'
import AssetLookupTypeView from './asset-lookup-type/pages/AssetLookupTypeView'
import AssetLookupValueCreate from './asset-lookup-value/pages/AssetLookupValueCreate'
import AssetLookupValueEdit from './asset-lookup-value/pages/AssetLookupValueEdit'
import AssetLookupValueList from './asset-lookup-value/pages/AssetLookupValueList'
import AssetLookupValueView from './asset-lookup-value/pages/AssetLookupValueView'
import AssetSpecificationMapCreate from './asset-specification-map/pages/AssetSpecificationMapCreate'
import AssetSpecificationMapEdit from './asset-specification-map/pages/AssetSpecificationMapEdit'
import AssetSpecificationMapList from './asset-specification-map/pages/AssetSpecificationMapList'
import AssetSpecificationMapView from './asset-specification-map/pages/AssetSpecificationMapView'
import BulkAssetReceiveForSplitCreate from './bulk-asset-receive-for-split/pages/BulkAssetReceiveForSplitCreate'
import BulkAssetReceiveForSplitEdit from './bulk-asset-receive-for-split/pages/BulkAssetReceiveForSplitEdit'
import BulkAssetReceiveForSplitList from './bulk-asset-receive-for-split/pages/BulkAssetReceiveForSplitList'
import CustodianCreate from './custodian/pages/CustodianCreate'
import CustodianEdit from './custodian/pages/CustodianEdit'
import CustodianList from './custodian/pages/CustodianList'
import CustodianView from './custodian/pages/CustodianView'
import DepreciationCategoryCreate from './depreciation-category/pages/DepreciationCategoryCreate'
import DepreciationCategoryEdit from './depreciation-category/pages/DepreciationCategoryEdit'
import DepreciationCategoryList from './depreciation-category/pages/DepreciationCategoryList'
import DepreciationCategoryView from './depreciation-category/pages/DepreciationCategoryView'
import LocationMasterCreate from './location-master/pages/LocationMasterCreate'
import LocationMasterEdit from './location-master/pages/LocationMasterEdit'
import LocationMasterList from './location-master/pages/LocationMasterList'
import LocationMasterView from './location-master/pages/LocationMasterView'
import MaintenanceAmcCreate from './maintenance-amc/pages/MaintenanceAmcCreate'
import MaintenanceAmcEdit from './maintenance-amc/pages/MaintenanceAmcEdit'
import MaintenanceAmcList from './maintenance-amc/pages/MaintenanceAmcList'
import MaintenanceAmcView from './maintenance-amc/pages/MaintenanceAmcView'
import GatePassCreate from './gate-pass/pages/GatePassCreate'
import GatePassEdit from './gate-pass/pages/GatePassEdit'
import GatePassList from './gate-pass/pages/GatePassList'
import GatePassView from './gate-pass/pages/GatePassView'
import AssetUnitOfMeasureCreate from './asset-unit-of-measure/pages/AssetUnitOfMeasureCreate'
import AssetUnitOfMeasureEdit from './asset-unit-of-measure/pages/AssetUnitOfMeasureEdit'
import AssetUnitOfMeasureList from './asset-unit-of-measure/pages/AssetUnitOfMeasureList'
import AssetUnitOfMeasureView from './asset-unit-of-measure/pages/AssetUnitOfMeasureView'

export const assetRoutes = [
  { path: 'asset/asset-assign-to-employee', element: <AssetAssignEmployeeList /> },
  { path: 'asset/asset-assign-to-employee/create', element: <AssetAssignEmployeeCreate /> },
  { path: 'asset/asset-assign-to-employee/:assetAssignmentId/view', element: <AssetAssignEmployeeView /> },
  { path: 'asset/asset-assign-to-employee/:assetAssignmentId/edit', element: <AssetAssignEmployeeEdit /> },
  { path: 'asset/asset-return-from-employee', element: <AssetReturnEmployeeList /> },
  { path: 'asset/asset-return-from-employee/create', element: <AssetReturnEmployeeCreate /> },
  { path: 'asset/asset-return-from-employee/:assetReturnId/view', element: <AssetReturnEmployeeView /> },
  { path: 'asset/asset-return-from-employee/:assetReturnId/edit', element: <AssetReturnEmployeeEdit /> },
  { path: 'asset/asset-transfer', element: <AssetTransferList /> },
  { path: 'asset/asset-transfer/create', element: <AssetTransferCreate /> },
  { path: 'asset/asset-transfer/:assetTransferId/view', element: <AssetTransferView /> },
  { path: 'asset/asset-transfer/:assetTransferId/edit', element: <AssetTransferEdit /> },
  { path: 'asset/maintenance-amc', element: <MaintenanceAmcList /> },
  { path: 'asset/maintenance-amc/create', element: <MaintenanceAmcCreate /> },
  { path: 'asset/maintenance-amc/:maintenanceId/view', element: <MaintenanceAmcView /> },
  { path: 'asset/maintenance-amc/:maintenanceId/edit', element: <MaintenanceAmcEdit /> },
  { path: 'asset/asset-disposal-retirement', element: <AssetDisposalList /> },
  { path: 'asset/asset-disposal-retirement/create', element: <AssetDisposalCreate /> },
  { path: 'asset/asset-disposal-retirement/:disposalId/view', element: <AssetDisposalView /> },
  { path: 'asset/asset-disposal-retirement/:disposalId/edit', element: <AssetDisposalEdit /> },
  { path: 'asset/asset-audit', element: <AssetAuditList /> },
  { path: 'asset/asset-audit/create', element: <AssetAuditCreate /> },
  { path: 'asset/asset-audit/:assetAuditId/view', element: <AssetAuditView /> },
  { path: 'asset/asset-audit/:assetAuditId/edit', element: <AssetAuditEdit /> },
  { path: 'asset/asset-repair', element: <AssetRepairList /> },
  { path: 'asset/asset-repair/create', element: <AssetRepairCreate /> },
  { path: 'asset/asset-repair/:repairId/view', element: <AssetRepairView /> },
  { path: 'asset/asset-repair/:repairId/edit', element: <AssetRepairEdit /> },
  { path: 'asset/asset-group', element: <AssetGroupList /> },
  { path: 'asset/asset-group/create', element: <AssetGroupCreate /> },
  { path: 'asset/asset-group/:assetGroupId/view', element: <AssetGroupView /> },
  { path: 'asset/asset-group/:assetGroupId/edit', element: <AssetGroupEdit /> },
  { path: 'asset/asset-item-information', element: <AssetItemInformationList /> },
  { path: 'asset/asset-item-information/create', element: <AssetItemInformationCreate /> },
  { path: 'asset/asset-item-information/:assetItemId/view', element: <AssetItemInformationView /> },
  { path: 'asset/asset-item-information/:assetItemId/edit', element: <AssetItemInformationEdit /> },
  { path: 'asset/asset-receive-register', element: <AssetReceiveRegisterList /> },
  { path: 'asset/asset-receive-register/create', element: <AssetReceiveRegisterCreate /> },
  { path: 'asset/asset-receive-register/:assetReceiveId/edit', element: <AssetReceiveRegisterEdit /> },
  { path: 'asset/asset-book-register', element: <AssetBookRegisterList /> },
  { path: 'asset/asset-book-register/create', element: <AssetBookRegisterCreate /> },
  { path: 'asset/asset-book-register/:id/view', element: <AssetBookRegisterView /> },
  { path: 'asset/asset-book-register/:id/edit', element: <AssetBookRegisterEdit /> },
  { path: 'asset/asset-movement', element: <AssetMovementList /> },
  { path: 'asset/asset-movement/create', element: <AssetMovementCreate /> },
  { path: 'asset/asset-movement/:id/view', element: <AssetMovementView /> },
  { path: 'asset/asset-movement/:id/edit', element: <AssetMovementEdit /> },
  { path: 'asset/asset-receive-register/asset-book-register', element: <AssetBookRegisterList /> },
  { path: 'asset/asset-receive-register/asset-book-register/create', element: <AssetBookRegisterCreate /> },
  { path: 'asset/asset-receive-register/asset-book-register/:id/view', element: <AssetBookRegisterView /> },
  { path: 'asset/asset-receive-register/asset-book-register/:id/edit', element: <AssetBookRegisterEdit /> },
  { path: 'bulk-asset-receive-for-split', element: <BulkAssetReceiveForSplitList /> },
  { path: 'asset/bulk-asset-receive-for-split/create', element: <BulkAssetReceiveForSplitCreate /> },
  { path: 'asset/bulk-asset-receive-for-split/:bulkAssetReceiveId/edit', element: <BulkAssetReceiveForSplitEdit /> },
  { path: 'asset/asset-specification-map', element: <AssetSpecificationMapList /> },
  { path: 'asset/asset-specification-map/create', element: <AssetSpecificationMapCreate /> },
  { path: 'asset/asset-specification-map/:assetSpecificationMapId/view', element: <AssetSpecificationMapView /> },
  { path: 'asset/asset-specification-map/:assetSpecificationMapId/edit', element: <AssetSpecificationMapEdit /> },
  { path: 'asset/custodian', element: <CustodianList /> },
  { path: 'asset/custodian/create', element: <CustodianCreate /> },
  { path: 'asset/custodian/:custodianId/view', element: <CustodianView /> },
  { path: 'asset/custodian/:custodianId/edit', element: <CustodianEdit /> },
  { path: 'asset/location-master', element: <LocationMasterList /> },
  { path: 'asset/location-master/create', element: <LocationMasterCreate /> },
  { path: 'asset/location-master/:locationMasterId/view', element: <LocationMasterView /> },
  { path: 'asset/location-master/:locationMasterId/edit', element: <LocationMasterEdit /> },
  { path: 'asset/asset-lookup-type', element: <AssetLookupTypeList /> },
  { path: 'asset/asset-lookup-type/create', element: <AssetLookupTypeCreate /> },
  { path: 'asset/asset-lookup-type/:assetLookupTypeId', element: <AssetLookupTypeView /> },
  { path: 'asset/asset-lookup-type/:assetLookupTypeId/view', element: <AssetLookupTypeView /> },
  { path: 'asset/asset-lookup-type/:assetLookupTypeId/edit', element: <AssetLookupTypeEdit /> },
  { path: 'asset/asset-lookup-value', element: <AssetLookupValueList /> },
  { path: 'asset/asset-lookup-value/create', element: <AssetLookupValueCreate /> },
  { path: 'asset/asset-lookup-value/:assetLookupValueId/view', element: <AssetLookupValueView /> },
  { path: 'asset/asset-lookup-value/:assetLookupValueId/edit', element: <AssetLookupValueEdit /> },
  { path: 'asset/depreciation-category', element: <DepreciationCategoryList /> },
  { path: 'asset/depreciation-category/create', element: <DepreciationCategoryCreate /> },
  { path: 'asset/depreciation-category/:depreciationCategoryId/view', element: <DepreciationCategoryView /> },
  { path: 'asset/depreciation-category/:depreciationCategoryId/edit', element: <DepreciationCategoryEdit /> },
  { path: 'asset/gate-pass', element: <GatePassList /> },
  { path: 'asset/gate-pass/create', element: <GatePassCreate /> },
  { path: 'asset/gate-pass/:gatePassId/view', element: <GatePassView /> },
  { path: 'asset/gate-pass/:gatePassId/edit', element: <GatePassEdit /> },
  { path: 'asset/asset-unit-of-measure', element: <AssetUnitOfMeasureList /> },
  { path: 'asset/asset-unit-of-measure/create', element: <AssetUnitOfMeasureCreate /> },
  { path: 'asset/asset-unit-of-measure/:assetUnitOfMeasureId/view', element: <AssetUnitOfMeasureView /> },
  { path: 'asset/asset-unit-of-measure/:assetUnitOfMeasureId/edit', element: <AssetUnitOfMeasureEdit /> },
]
