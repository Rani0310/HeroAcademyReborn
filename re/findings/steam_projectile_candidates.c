// ==== 00433680  role=distance->duration (called from FUN_0042d720, gated on ProjectileInfo+200)  FUN_00433680 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

float10 __thiscall FUN_00433680(int param_1,float param_2)

{
  float10 fVar1;
  
  if ((*(int *)(param_1 + 0xd4) == 2) && (*(int *)(param_1 + 0xd0) == 0)) {
    param_2 = *(float *)(param_1 + 0xdc) + *(float *)(param_1 + 0xdc);
  }
  if (0.0 < *(float *)(param_1 + 0xcc)) {
    fVar1 = (float10)_CIsqrt(param_1);
    return (float10)(float)fVar1;
  }
  return (float10)(param_2 / *(float *)(param_1 + 200));
}



// ==== 0048d520  role=ProjectileInfo field populate (called after its ctor in the stat loader)  FUN_0048d520 ====

undefined4 FUN_0048d520(int param_1)

{
  char *pcVar1;
  undefined4 *puVar2;
  char cVar3;
  int in_EAX;
  char *pcVar4;
  undefined1 *puVar5;
  int iVar6;
  char *pcVar7;
  char *pcVar8;
  
  if (in_EAX == 0) {
    return 0;
  }
  puVar2 = *(undefined4 **)(in_EAX + 0x18);
  do {
    if (puVar2 == (undefined4 *)0x0) {
      return 1;
    }
    pcVar8 = (char *)*puVar2;
    pcVar4 = pcVar8;
    if (pcVar8 == (char *)0x0) {
      pcVar4 = &DAT_005a1020;
    }
    pcVar7 = "Art";
    if (pcVar8 == (char *)0x0) {
      iVar6 = 0;
    }
    else {
      iVar6 = puVar2[2];
    }
    pcVar1 = pcVar4 + iVar6;
    if (pcVar4 == pcVar1) {
LAB_0048d5ab:
      pcVar4 = pcVar8;
      if (pcVar8 == (char *)0x0) {
        pcVar4 = &DAT_005a1020;
      }
      pcVar7 = "Art2";
      if (pcVar8 == (char *)0x0) {
        iVar6 = 0;
      }
      else {
        iVar6 = puVar2[2];
      }
      pcVar8 = pcVar4 + iVar6;
      if (pcVar4 != pcVar8) {
        do {
          if (*pcVar7 == '\0') goto LAB_0048d5e5;
          if (*pcVar7 != *pcVar4) goto LAB_0048d61b;
          pcVar4 = pcVar4 + 1;
          pcVar7 = pcVar7 + 1;
        } while (pcVar4 != pcVar8);
        if (*pcVar7 == '\0') {
LAB_0048d5e5:
          if (*pcVar4 == '\0') {
            pcVar8 = (char *)puVar2[1];
            if (pcVar8 == (char *)0x0) {
              pcVar8 = &DAT_005a1020;
            }
            pcVar4 = pcVar8;
            do {
              cVar3 = *pcVar4;
              pcVar4 = pcVar4 + 1;
            } while (cVar3 != '\0');
            FUN_004029a0(pcVar8,(int)pcVar4 - (int)(pcVar8 + 1));
            goto LAB_0048d8ad;
          }
        }
      }
LAB_0048d61b:
      cVar3 = FUN_0041d090();
      if (cVar3 == '\0') {
        cVar3 = FUN_0041d090();
        if (cVar3 == '\0') {
          cVar3 = FUN_0041d090();
          if (cVar3 == '\0') {
            cVar3 = FUN_0041d090();
            if (cVar3 == '\0') {
              cVar3 = FUN_0041d090();
              if (cVar3 == '\0') {
                cVar3 = FUN_0041d090();
                if (cVar3 == '\0') {
                  cVar3 = FUN_0041d090();
                  if (cVar3 == '\0') {
                    cVar3 = FUN_0041d090();
                    if (cVar3 == '\0') {
                      cVar3 = FUN_0041d090();
                      if (cVar3 == '\0') {
                        cVar3 = FUN_0041d090();
                        if (cVar3 == '\0') {
                          cVar3 = FUN_0041d090();
                          if (cVar3 == '\0') {
                            cVar3 = FUN_0041d090();
                            if (cVar3 != '\0') {
                              *(undefined1 *)(param_1 + 0xe0) = 1;
                            }
                          }
                          else {
                            FUN_00427420(param_1 + 0xdc);
                          }
                        }
                        else {
                          FUN_00427420(param_1 + 0xd8);
                        }
                      }
                      else {
                        cVar3 = FUN_0041d0e0();
                        if (cVar3 == '\0') {
                          cVar3 = FUN_0041d0e0();
                          if (cVar3 != '\0') {
                            *(undefined4 *)(param_1 + 0xd4) = 2;
                          }
                        }
                        else {
                          *(undefined4 *)(param_1 + 0xd4) = 1;
                        }
                      }
                    }
                    else {
                      cVar3 = FUN_0041d0e0();
                      if (cVar3 == '\0') {
                        cVar3 = FUN_0041d0e0();
                        if (cVar3 == '\0') {
                          cVar3 = FUN_0041d0e0();
                          if (cVar3 != '\0') {
                            *(undefined4 *)(param_1 + 0xd0) = 2;
                          }
                        }
                        else {
                          *(undefined4 *)(param_1 + 0xd0) = 1;
                        }
                      }
                      else {
                        *(undefined4 *)(param_1 + 0xd0) = 0;
                      }
                    }
                  }
                  else {
                    FUN_00427420(param_1 + 0xcc);
                  }
                }
                else {
                  FUN_00427420(param_1 + 200);
                }
              }
              else {
                puVar5 = (undefined1 *)puVar2[1];
                if (puVar5 == (undefined1 *)0x0) {
                  puVar5 = &DAT_005a1020;
                }
                FUN_0040c2c0(puVar5);
              }
            }
            else {
              puVar5 = (undefined1 *)puVar2[1];
              if (puVar5 == (undefined1 *)0x0) {
                puVar5 = &DAT_005a1020;
              }
              FUN_0040c2c0(puVar5);
            }
          }
          else {
            pcVar8 = (char *)puVar2[1];
            if (pcVar8 == (char *)0x0) {
              pcVar8 = &DAT_005a1020;
            }
            pcVar4 = pcVar8;
            do {
              cVar3 = *pcVar4;
              pcVar4 = pcVar4 + 1;
            } while (cVar3 != '\0');
            FUN_004029a0(pcVar8,(int)pcVar4 - (int)(pcVar8 + 1));
          }
        }
        else {
          pcVar8 = (char *)puVar2[1];
          if (pcVar8 == (char *)0x0) {
            pcVar8 = &DAT_005a1020;
          }
          pcVar4 = pcVar8;
          do {
            cVar3 = *pcVar4;
            pcVar4 = pcVar4 + 1;
          } while (cVar3 != '\0');
          FUN_004029a0(pcVar8,(int)pcVar4 - (int)(pcVar8 + 1));
        }
      }
      else {
        pcVar8 = (char *)puVar2[1];
        if (pcVar8 == (char *)0x0) {
          pcVar8 = &DAT_005a1020;
        }
        pcVar4 = pcVar8;
        do {
          cVar3 = *pcVar4;
          pcVar4 = pcVar4 + 1;
        } while (cVar3 != '\0');
        FUN_004029a0(pcVar8,(int)pcVar4 - (int)(pcVar8 + 1));
      }
    }
    else {
      do {
        if (*pcVar7 == '\0') goto LAB_0048d579;
        if (*pcVar7 != *pcVar4) goto LAB_0048d5ab;
        pcVar4 = pcVar4 + 1;
        pcVar7 = pcVar7 + 1;
      } while (pcVar4 != pcVar1);
      if (*pcVar7 != '\0') goto LAB_0048d5ab;
LAB_0048d579:
      if (*pcVar4 != '\0') goto LAB_0048d5ab;
      pcVar8 = (char *)puVar2[1];
      if (pcVar8 == (char *)0x0) {
        pcVar8 = &DAT_005a1020;
      }
      pcVar4 = pcVar8;
      do {
        cVar3 = *pcVar4;
        pcVar4 = pcVar4 + 1;
      } while (cVar3 != '\0');
      FUN_004029a0(pcVar8,(int)pcVar4 - (int)(pcVar8 + 1));
    }
LAB_0048d8ad:
    puVar2 = (undefined4 *)puVar2[0xb];
  } while( true );
}



