// ==== 0044f440  FUN_0044f440  size=421 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

undefined1 FUN_0044f440(int *param_1)

{
  int iVar1;
  char cVar2;
  undefined1 uVar3;
  int in_EAX;
  int iVar4;
  int iVar5;
  int unaff_ESI;
  float fVar6;
  CCPoint local_50 [8];
  CCPoint local_48 [8];
  CCPoint local_40 [8];
  CCPoint local_38 [8];
  int local_30;
  int local_28;
  int local_24;
  int local_20;
  int local_1c;
  int local_18;
  int local_14;
  int local_10;
  undefined1 local_9;
  
  local_28 = *(int *)(in_EAX + 0x48);
  local_24 = *(int *)(in_EAX + 0x4c);
  local_20 = *(int *)(in_EAX + 0x48);
  iVar5 = *(int *)(unaff_ESI + 0x48);
  iVar1 = *(int *)(unaff_ESI + 0x4c);
  local_30 = iVar5;
  if (local_20 < iVar5) {
    local_30 = local_20;
    local_20 = iVar5;
  }
  iVar5 = iVar1;
  local_1c = local_24;
  if (local_24 < iVar1) {
    iVar5 = local_24;
    local_1c = iVar1;
  }
  local_9 = 0;
  uVar3 = 0;
  if (iVar5 <= local_1c) {
    do {
      local_18 = local_30;
      local_14 = iVar5;
      if (local_30 <= local_20) {
        do {
          if (((local_18 != *(int *)(unaff_ESI + 0x48)) || (iVar5 != *(int *)(unaff_ESI + 0x4c))) &&
             ((local_18 != local_28 || (iVar5 != local_24)))) {
            iVar4 = (**(code **)(**(int **)(unaff_ESI + 0x44) + 0x54))(&local_18);
            iVar1 = *(int *)(unaff_ESI + 0x20);
            iVar5 = local_14;
            if (((((-1 < iVar4) && (iVar4 < *(int *)(iVar1 + 0x44) - *(int *)(iVar1 + 0x40) >> 2))
                 && (iVar1 = *(int *)(*(int *)(iVar1 + 0x40) + iVar4 * 4), iVar1 != 0)) &&
                ((*(int *)(iVar1 + 0x30) != 10 && (*(int *)(iVar1 + 0x30) != 9)))) &&
               ((*(int *)(iVar1 + 0x2c) != *(int *)(unaff_ESI + 0x2c) &&
                (cVar2 = FUN_0044bb70(iVar1,8), iVar5 = local_14, cVar2 == '\0')))) {
              local_10 = local_28 - local_18;
              cocos2d::CCPoint::CCPoint(local_48,(float)local_10,(float)(local_24 - local_14));
              cocos2d::ccpNormalize(local_38);
              local_10 = local_18 - *(int *)(unaff_ESI + 0x48);
              cocos2d::CCPoint::CCPoint
                        (local_50,(float)local_10,(float)(local_14 - *(int *)(unaff_ESI + 0x4c)));
              cocos2d::ccpNormalize(local_40);
              fVar6 = cocos2d::ccpAngle(local_40,local_38);
              iVar5 = local_14;
              if (fVar6 < (float)_DAT_0052c2e0) {
                local_9 = 1;
                if (param_1 != (int *)0x0) {
                  *param_1 = iVar1;
                }
                break;
              }
            }
          }
          local_18 = local_18 + 1;
        } while (local_18 <= local_20);
      }
      iVar5 = iVar5 + 1;
      uVar3 = local_9;
    } while (iVar5 <= local_1c);
  }
  return uVar3;
}



