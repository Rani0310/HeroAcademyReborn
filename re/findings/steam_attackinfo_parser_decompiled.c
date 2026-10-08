// ==== 0048dd80  FUN_0048dd80 (AttackInfo sub-parser) ====

void FUN_0048dd80(int param_1,int param_2)

{
  char *pcVar1;
  undefined4 **ppuVar2;
  undefined4 **ppuVar3;
  char cVar4;
  char *pcVar5;
  undefined4 *puVar6;
  int *piVar7;
  undefined4 uVar8;
  long lVar9;
  int iVar10;
  undefined1 *puVar11;
  char *pcVar12;
  char *pcVar13;
  int *unaff_FS_OFFSET;
  double dVar14;
  uint uVar15;
  undefined4 *local_3c [2];
  int local_34;
  void *local_30 [4];
  undefined4 local_20;
  uint local_1c;
  uint local_14;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_004faf18;
  local_10 = *unaff_FS_OFFSET;
  local_14 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  local_34 = param_1;
  if (param_2 != 0) {
    uVar15 = local_14;
    for (local_3c[1] = *(undefined4 **)(param_2 + 0x18); local_3c[1] != (undefined4 *)0x0;
        local_3c[1] = (undefined4 *)local_3c[1][0xb]) {
      pcVar12 = (char *)*local_3c[1];
      pcVar5 = pcVar12;
      if (pcVar12 == (char *)0x0) {
        pcVar5 = &DAT_005a1020;
      }
      pcVar13 = "AttachProto";
      if (pcVar12 == (char *)0x0) {
        iVar10 = 0;
      }
      else {
        iVar10 = local_3c[1][2];
      }
      pcVar12 = pcVar5 + iVar10;
      if (pcVar5 != pcVar12) {
        do {
          if (*pcVar13 == '\0') goto LAB_0048de1d;
          if (*pcVar13 != *pcVar5) goto LAB_0048def3;
          pcVar5 = pcVar5 + 1;
          pcVar13 = pcVar13 + 1;
        } while (pcVar5 != pcVar12);
        if (*pcVar13 == '\0') {
LAB_0048de1d:
          if (*pcVar5 == '\0') {
            pcVar12 = (char *)local_3c[1][1];
            if (pcVar12 == (char *)0x0) {
              pcVar12 = &DAT_005a1020;
            }
            local_1c = 0xf;
            local_20 = 0;
            local_30[0] = (void *)((uint)local_30[0] & 0xffffff00);
            pcVar5 = pcVar12;
            do {
              cVar4 = *pcVar5;
              pcVar5 = pcVar5 + 1;
            } while (cVar4 != '\0');
            FUN_004029a0(pcVar12,(int)pcVar5 - (int)(pcVar12 + 1));
            local_8 = 0;
            puVar6 = (undefined4 *)FUN_0043a9b0(local_30);
            iVar10 = local_34;
            ppuVar2 = *(undefined4 ***)(local_34 + 100);
            local_3c[0] = puVar6;
            if ((local_3c < ppuVar2) &&
               (ppuVar3 = *(undefined4 ***)(local_34 + 0x60), ppuVar3 <= local_3c)) {
              if (ppuVar2 == *(undefined4 ***)(local_34 + 0x68)) {
                FUN_00403450();
              }
              if (*(undefined4 **)(iVar10 + 100) != (undefined4 *)0x0) {
                **(undefined4 **)(iVar10 + 100) =
                     *(undefined4 *)
                      (*(int *)(iVar10 + 0x60) + ((int)local_3c - (int)ppuVar3 >> 2) * 4);
              }
            }
            else {
              if (ppuVar2 == *(undefined4 ***)(local_34 + 0x68)) {
                FUN_00403450();
              }
              if (*(undefined4 **)(iVar10 + 100) != (undefined4 *)0x0) {
                **(undefined4 **)(iVar10 + 100) = puVar6;
              }
            }
            *(int *)(iVar10 + 100) = *(int *)(iVar10 + 100) + 4;
            local_8 = 0xffffffff;
            if (0xf < local_1c) {
              operator_delete(local_30[0]);
            }
            local_1c = 0xf;
            local_20 = 0;
            local_30[0] = (void *)((uint)local_30[0] & 0xffffff00);
          }
        }
      }
LAB_0048def3:
    }
    local_3c[1] = (undefined4 *)0x0;
    for (puVar6 = *(undefined4 **)(param_2 + 0x20); puVar6 != (undefined4 *)0x0;
        puVar6 = (undefined4 *)puVar6[6]) {
      pcVar12 = (char *)*puVar6;
      pcVar5 = pcVar12;
      if (pcVar12 == (char *)0x0) {
        pcVar5 = &DAT_005a1020;
      }
      pcVar13 = "meleeDamageMultiplier";
      if (pcVar12 == (char *)0x0) {
        iVar10 = 0;
      }
      else {
        iVar10 = puVar6[2];
      }
      pcVar1 = pcVar5 + iVar10;
      if (pcVar5 == pcVar1) {
LAB_0048df81:
        pcVar5 = pcVar12;
        if (pcVar12 == (char *)0x0) {
          pcVar5 = &DAT_005a1020;
        }
        pcVar13 = "rangedDamageMultiplier";
        if (pcVar12 == (char *)0x0) {
          iVar10 = 0;
        }
        else {
          iVar10 = puVar6[2];
        }
        pcVar1 = pcVar5 + iVar10;
        if (pcVar5 != pcVar1) {
          do {
            if (*pcVar13 == '\0') goto LAB_0048dfb8;
            if (*pcVar13 != *pcVar5) goto LAB_0048dff0;
            pcVar5 = pcVar5 + 1;
            pcVar13 = pcVar13 + 1;
          } while (pcVar5 != pcVar1);
          if (*pcVar13 == '\0') {
LAB_0048dfb8:
            if (*pcVar5 == '\0') {
              piVar7 = _errno();
              *piVar7 = 0;
              pcVar12 = (char *)puVar6[1];
              if (pcVar12 == (char *)0x0) {
                pcVar12 = &DAT_005a1020;
              }
              dVar14 = strtod(pcVar12,(char **)0x0);
              *(float *)(local_34 + 8) = (float)dVar14;
              _errno();
              goto LAB_0048e5bc;
            }
          }
        }
LAB_0048dff0:
        pcVar5 = pcVar12;
        if (pcVar12 == (char *)0x0) {
          pcVar5 = &DAT_005a1020;
        }
        pcVar13 = "meleeAnim";
        if (pcVar12 == (char *)0x0) {
          iVar10 = 0;
        }
        else {
          iVar10 = puVar6[2];
        }
        pcVar1 = pcVar5 + iVar10;
        if (pcVar5 != pcVar1) {
          do {
            if (*pcVar13 == '\0') goto LAB_0048e027;
            if (*pcVar13 != *pcVar5) goto LAB_0048e04a;
            pcVar5 = pcVar5 + 1;
            pcVar13 = pcVar13 + 1;
          } while (pcVar5 != pcVar1);
          if (*pcVar13 == '\0') {
LAB_0048e027:
            if (*pcVar5 == '\0') {
              uVar8 = FUN_00404120();
              *(undefined4 *)(local_34 + 0xc) = uVar8;
              goto LAB_0048e5bc;
            }
          }
        }
LAB_0048e04a:
        pcVar5 = pcVar12;
        if (pcVar12 == (char *)0x0) {
          pcVar5 = &DAT_005a1020;
        }
        pcVar13 = "rangedAnim";
        if (pcVar12 == (char *)0x0) {
          iVar10 = 0;
        }
        else {
          iVar10 = puVar6[2];
        }
        pcVar12 = pcVar5 + iVar10;
        if (pcVar5 != pcVar12) {
          do {
            if (*pcVar13 == '\0') goto LAB_0048e085;
            if (*pcVar13 != *pcVar5) goto LAB_0048e0a8;
            pcVar5 = pcVar5 + 1;
            pcVar13 = pcVar13 + 1;
          } while (pcVar5 != pcVar12);
          if (*pcVar13 == '\0') {
LAB_0048e085:
            if (*pcVar5 == '\0') {
              uVar8 = FUN_00404120();
              *(undefined4 *)(local_34 + 0x10) = uVar8;
              goto LAB_0048e5bc;
            }
          }
        }
LAB_0048e0a8:
        cVar4 = FUN_0041d090(uVar15);
        if (cVar4 == '\0') {
          cVar4 = FUN_0041d090();
          if (cVar4 == '\0') {
            cVar4 = FUN_0041d090();
            if (cVar4 == '\0') {
              cVar4 = FUN_0041d090();
              if (cVar4 == '\0') {
                cVar4 = FUN_0041d090();
                if (cVar4 == '\0') {
                  cVar4 = FUN_0041d090();
                  if (cVar4 == '\0') {
                    cVar4 = FUN_0041d090();
                    if (cVar4 == '\0') {
                      cVar4 = FUN_0041d090();
                      if (cVar4 == '\0') {
                        cVar4 = FUN_0041d090();
                        if (cVar4 == '\0') {
                          cVar4 = FUN_0041d090();
                          if (cVar4 == '\0') {
                            cVar4 = FUN_0041d090();
                            if (cVar4 == '\0') {
                              cVar4 = FUN_0041d090();
                              if (cVar4 == '\0') {
                                cVar4 = FUN_0041d090();
                                if (cVar4 == '\0') {
                                  cVar4 = FUN_0041d090();
                                  if (cVar4 == '\0') {
                                    cVar4 = FUN_0041d090();
                                    if (cVar4 == '\0') {
                                      cVar4 = FUN_0041d090();
                                      if (cVar4 == '\0') {
                                        cVar4 = FUN_0041d090();
                                        if (cVar4 == '\0') {
                                          cVar4 = FUN_0041d090();
                                          if (cVar4 == '\0') {
                                            cVar4 = FUN_0041d090();
                                            if (cVar4 == '\0') {
                                              cVar4 = FUN_0041d090();
                                              if (cVar4 == '\0') {
                                                cVar4 = FUN_0041d090();
                                                if (cVar4 == '\0') {
                                                  cVar4 = FUN_0041d090();
                                                  if (cVar4 == '\0') {
                                                    cVar4 = FUN_0041d090();
                                                    if (cVar4 == '\0') {
                                                      cVar4 = FUN_0041d090();
                                                      if (cVar4 == '\0') {
                                                        cVar4 = FUN_0041d090();
                                                        if (cVar4 == '\0') {
                                                          cVar4 = FUN_0041d090();
                                                          if (cVar4 == '\0') {
                                                            cVar4 = FUN_0041d090();
                                                            if (cVar4 == '\0') {
                                                              cVar4 = FUN_0041d090();
                                                              if (cVar4 == '\0') {
                                                                cVar4 = FUN_0041d090();
                                                                if (cVar4 == '\0') {
                                                                  cVar4 = FUN_0041d090();
                                                                  if (cVar4 == '\0') {
                                                                    cVar4 = FUN_0041d090();
                                                                    if (cVar4 == '\0') {
                                                                      cVar4 = FUN_0041d090();
                                                                      if (cVar4 == '\0') {
                                                                        cVar4 = FUN_0041d090();
                                                                        if (cVar4 == '\0') {
                                                                          cVar4 = FUN_0041d090();
                                                                          if (cVar4 == '\0') {
                                                                            cVar4 = FUN_0041d090();
                                                                            if (cVar4 == '\0') {
                                                                              cVar4 = FUN_0041d090()
                                                                              ;
                                                                              if (cVar4 == '\0') {
                                                                                cVar4 = FUN_0041d090
                                                  ();
                                                  if (cVar4 == '\0') {
                                                    cVar4 = FUN_0041d090();
                                                    if (cVar4 == '\0') {
                                                      cVar4 = FUN_0041d090();
                                                      if (cVar4 != '\0') {
                                                        iVar10 = local_34 + 0x70;
                                                        goto LAB_0048e5b7;
                                                      }
                                                    }
                                                    else {
                                                      *(undefined1 *)(local_34 + 0xb0) = 1;
                                                    }
                                                  }
                                                  else {
                                                    FUN_00427420(local_34 + 0xac);
                                                  }
                                                  }
                                                  else {
                                                    FUN_0041d130(local_34 + 0xa8);
                                                  }
                                                  }
                                                  else {
                                                    FUN_0041d130(local_34 + 0xa4);
                                                  }
                                                  }
                                                  else {
                                                    FUN_0041d130(local_34 + 0xa0);
                                                  }
                                                  }
                                                  else {
                                                    puVar11 = (undefined1 *)puVar6[1];
                                                    if (puVar11 == (undefined1 *)0x0) {
                                                      puVar11 = &DAT_005a1020;
                                                    }
                                                    FUN_0040c2c0(puVar11);
                                                  }
                                                  }
                                                  else {
                                                    FUN_00427420(local_34 + 0x80);
                                                  }
                                                  }
                                                  else {
                                                    FUN_00427420(local_34 + 0x7c);
                                                  }
                                                  }
                                                  else {
                                                    FUN_00427420(local_34 + 0x78);
                                                  }
                                                  }
                                                  else {
                                                    *(undefined1 *)(local_34 + 0x75) = 1;
                                                  }
                                                  }
                                                  else {
                                                    *(undefined1 *)(local_34 + 0x74) = 1;
                                                  }
                                                  }
                                                  else {
                                                    *(undefined1 *)(local_34 + 0x73) = 1;
                                                  }
                                                  }
                                                  else {
                                                    *(undefined1 *)(local_34 + 0x72) = 1;
                                                  }
                                                  }
                                                  else {
                                                    *(undefined1 *)(local_34 + 0x71) = 1;
                                                  }
                                                  }
                                                  else {
                                                    FUN_00427420(local_34 + 0x5c);
                                                  }
                                                  }
                                                  else {
                                                    FUN_0041d130(local_34 + 0x58);
                                                  }
                                                  goto LAB_0048e5bc;
                                                  }
                                                  iVar10 = local_34 + 0x54;
                                                }
                                                else {
                                                  iVar10 = local_34 + 0x53;
                                                }
                                              }
                                              else {
                                                iVar10 = local_34 + 0x52;
                                              }
                                            }
                                            else {
                                              iVar10 = local_34 + 0x51;
                                            }
                                          }
                                          else {
                                            iVar10 = local_34 + 0x50;
                                          }
LAB_0048e5b7:
                                          FUN_0041d1c0(iVar10);
                                        }
                                        else {
                                          FUN_00427420(local_34 + 0x4c);
                                        }
                                      }
                                      else {
                                        FUN_0041d130(local_34 + 0x48);
                                      }
                                    }
                                    else {
                                      FUN_00427420(local_34 + 0x44);
                                    }
                                  }
                                  else {
                                    FUN_00427420(local_34 + 0x40);
                                  }
                                }
                                else {
                                  FUN_0041d130(local_34 + 0x3c);
                                }
                              }
                              else {
                                *(undefined1 *)(local_34 + 0x38) = 1;
                              }
                            }
                            else {
                              FUN_00427420(local_34 + 0x34);
                            }
                          }
                          else {
                            FUN_0041d130(local_34 + 0x30);
                          }
                        }
                        else {
                          FUN_0041d130(local_34 + 0x2c);
                        }
                      }
                      else {
                        FUN_0041d130(local_34 + 0x28);
                      }
                    }
                    else {
                      *(undefined1 *)(local_34 + 0x26) = 1;
                    }
                  }
                  else {
                    *(undefined1 *)(local_34 + 0x25) = 1;
                  }
                }
                else {
                  *(undefined1 *)(local_34 + 0x24) = 1;
                }
              }
              else {
                FUN_00427420(local_34 + 0x20);
              }
            }
            else {
              FUN_0041d130(local_34 + 0x1c);
            }
          }
          else {
            FUN_0041d130(local_34 + 0x18);
          }
        }
        else {
          piVar7 = _errno();
          *piVar7 = 0;
          pcVar12 = (char *)puVar6[1];
          if (pcVar12 == (char *)0x0) {
            pcVar12 = &DAT_005a1020;
          }
          lVar9 = strtol(pcVar12,(char **)0x0,10);
          *(long *)(local_34 + 0x14) = lVar9;
          _errno();
        }
      }
      else {
        do {
          if (*pcVar13 == '\0') goto LAB_0048df49;
          if (*pcVar13 != *pcVar5) goto LAB_0048df81;
          pcVar5 = pcVar5 + 1;
          pcVar13 = pcVar13 + 1;
        } while (pcVar5 != pcVar1);
        if (*pcVar13 != '\0') goto LAB_0048df81;
LAB_0048df49:
        if (*pcVar5 != '\0') goto LAB_0048df81;
        piVar7 = _errno();
        *piVar7 = 0;
        pcVar12 = (char *)puVar6[1];
        if (pcVar12 == (char *)0x0) {
          pcVar12 = &DAT_005a1020;
        }
        dVar14 = strtod(pcVar12,(char **)0x0);
        *(float *)(local_34 + 4) = (float)dVar14;
        _errno();
      }
LAB_0048e5bc:
      if (puVar6[4] == 0) break;
    }
  }
  *unaff_FS_OFFSET = local_10;
  __security_check_cookie(local_14 ^ (uint)&stack0xfffffffc);
  return;
}


