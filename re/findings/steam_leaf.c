// ==== 0044c630  role=shared-leaf  FUN_0044c630 ====

char FUN_0044c630(int param_1)

{
  int iVar1;
  int *piVar2;
  char cVar3;
  int in_EAX;
  int iVar4;
  int iVar5;
  undefined4 uVar6;
  int iVar7;
  
  if (*(int *)(in_EAX + 0x50) != 0) {
    iVar7 = 0;
    iVar4 = (**(code **)(**(int **)(in_EAX + 0x50) + 0x48))();
    if (0 < iVar4) {
      do {
        iVar4 = (**(code **)(**(int **)(in_EAX + 0x50) + 0x4c))(iVar7);
        if ((iVar4 != 0) && (*(int *)(iVar4 + 0x24) == param_1)) {
          if (*(int *)(*(int *)(in_EAX + 0x20) + 0x60) != 0) {
            iVar5 = FUN_004314e0();
            if (iVar5 != 0) {
              *(undefined4 *)(iVar5 + 0x94) = *(undefined4 *)(iVar4 + 0x28);
            }
          }
          cVar3 = (**(code **)(**(int **)(in_EAX + 0x50) + 0x84))(iVar7);
          if (cVar3 != '\0') {
            iVar7 = FUN_0043a940(*(undefined4 *)(iVar4 + 0x28));
            if (0 < *(int *)(iVar7 + 0x134)) {
              iVar7 = *(int *)(in_EAX + 0x38);
              iVar5 = FUN_0044dbf0(in_EAX,0);
              if (iVar5 < iVar7) {
                uVar6 = FUN_0044dbf0(in_EAX,0);
                FUN_00449180(uVar6);
              }
            }
            iVar7 = *(int *)(iVar4 + 0x2c);
            iVar5 = *(int *)(in_EAX + 0x20);
            if ((((-1 < iVar7) && (iVar7 < *(int *)(iVar5 + 0x34) - *(int *)(iVar5 + 0x30) >> 2)) &&
                (iVar1 = *(int *)(*(int *)(iVar5 + 0x30) + iVar7 * 4), iVar1 != 0)) &&
               (*(int *)(iVar1 + 0x20) != 0)) {
              if ((iVar7 < 0) || (*(int *)(iVar5 + 0x34) - *(int *)(iVar5 + 0x30) >> 2 <= iVar7)) {
                iVar7 = 0;
              }
              else {
                iVar7 = *(int *)(*(int *)(iVar5 + 0x30) + iVar7 * 4);
              }
              (**(code **)(**(int **)(in_EAX + 0x50) + 0x98))(param_1,*(undefined4 *)(iVar7 + 0x20))
              ;
            }
            if ((*(int *)(iVar4 + 0x1c) != 0) &&
               (piVar2 = *(int **)(*(int *)(iVar4 + 0x1c) + 0x28), piVar2 != (int *)0x0)) {
              (**(code **)(*piVar2 + 0x78))(0);
            }
            uVar6 = *(undefined4 *)(iVar4 + 0x28);
            iVar7 = FUN_0043a940(uVar6);
            if (*(int *)(iVar7 + 0x1fc) != 0) {
              iVar7 = FUN_0043a940(uVar6);
              if (*(char *)(*(int *)(iVar7 + 0x1fc) + 0x23) != '\0') {
                if (*(int *)(iVar4 + 0x2c) == *(int *)(*(int *)(in_EAX + 0x20) + 0x28)) {
                  (**(code **)(**(int **)(*(int *)(in_EAX + 0x20) + 0x9c) + 0xdc))
                            (uVar6,0xffffffff,*(int *)(iVar4 + 0x2c));
                }
              }
            }
          }
          return cVar3;
        }
        iVar7 = iVar7 + 1;
        iVar4 = (**(code **)(**(int **)(in_EAX + 0x50) + 0x48))();
      } while (iVar7 < iVar4);
    }
  }
  return '\0';
}



// ==== 0043a940  role=entity-type-info-accessor  FUN_0043a940 ====

undefined4 __thiscall FUN_0043a940(int param_1,int param_2)

{
  FUN_0043ab00();
  if (param_1 != DAT_0059f370) {
    return *(undefined4 *)(DAT_0059f35c + *(int *)(param_1 + 0x10) * 4);
  }
  if ((-1 < param_2) && (param_2 < DAT_0059f360 - DAT_0059f35c >> 2)) {
    return *(undefined4 *)(DAT_0059f35c + param_2 * 4);
  }
  return 0;
}



// ==== 00443300  role=legality-helper-gate  FUN_00443300 ====

undefined4 FUN_00443300(undefined4 param_1,undefined4 param_2)

{
  uint uVar1;
  int iVar2;
  void *pvVar3;
  int *piVar4;
  int unaff_ESI;
  undefined4 unaff_EDI;
  int *unaff_FS_OFFSET;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_004fb89c;
  local_10 = *unaff_FS_OFFSET;
  uVar1 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  iVar2 = FUN_0043a940(unaff_EDI);
  if (iVar2 == 0) {
    *unaff_FS_OFFSET = local_10;
    return 0;
  }
  *(undefined4 *)(unaff_ESI + 0x24) = param_1;
  *(undefined4 *)(unaff_ESI + 0x28) = unaff_EDI;
  *(undefined4 *)(unaff_ESI + 0x2c) = param_2;
  *(undefined4 *)(unaff_ESI + 0x38) = *(undefined4 *)(iVar2 + 0x134);
  *(undefined4 *)(unaff_ESI + 0x40) = 0;
  *(undefined4 *)(unaff_ESI + 0x3c) = 0;
  *(undefined4 *)(unaff_ESI + 0x54) = *(undefined4 *)(iVar2 + 0x17c);
  pvVar3 = operator_new(100);
  local_8 = 0;
  if (pvVar3 == (void *)0x0) {
    piVar4 = (int *)0x0;
  }
  else {
    piVar4 = (int *)FUN_004522c0(pvVar3);
  }
  local_8 = 0xffffffff;
  *(int **)(unaff_ESI + 0x50) = piVar4;
  (**(code **)(*piVar4 + 0x2c))(0x14,1,uVar1);
  *unaff_FS_OFFSET = local_10;
  return 1;
}



