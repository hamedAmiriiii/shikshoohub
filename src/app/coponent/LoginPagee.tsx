"use client"
import { Box, Button, TextField, Typography } from '@mui/material'
import React, { useState } from 'react'
import PhoneNumberInput from './PhoneNumberInput/PhoneNumberInput'
import { apiRequestError } from '../lib/apiRequestError';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useRouter } from 'next/navigation';
import { isSenfAdminUser, isShopOnlyAccount, SENF_APP_HOME, SENF_STAFF_HOME } from '@/app/lib/senfAkasi';

export default function LoginPagee() {
    const router = useRouter();
    const [phon, setPhon] = useState("");
    const [password, setPassword] = useState("");

    const onChangePhone = (e) => {
        setPhon(!e.startsWith("0") ? "0" + e : e)
    }
    const handleChangetext = (e) => {
        setPassword(e.target.value)
    }
    const send = () => {
        let username = phon
        if (username !== "" && password !== "") {
            if (username.length == 11 && username.substring(0, 2) === "09") {
                let data = {
                    username,
                    password,
                }
                apiRequestError("Post", {}, { ...data, project_type: "senf" }, "/api/auth/login", false, false, "").then((res) => {
                    if (res.hasError) {
                        let readableMessage = "خطا در ورود";
                        try {
                          const parsedResponse = JSON.parse(res.errorText);
                          readableMessage = parsedResponse.message || readableMessage;
                        } catch {
                          readableMessage = res.errorText || readableMessage;
                        }
                        if (/\/oil|تعویض روغن/.test(readableMessage)) {
                          toast.error(
                            <span>
                              {readableMessage}{" "}
                              <a href="/oil" style={{ fontWeight: 800, textDecoration: "underline" }}>
                                ورود تعویض روغن
                              </a>
                            </span>
                          );
                          return;
                        }
                        if (/\/admin|فروشگاه/.test(readableMessage)) {
                          toast.error(
                            <span>
                              {readableMessage}{" "}
                              <a href="/admin/login" style={{ fontWeight: 800, textDecoration: "underline" }}>
                                ورود فروشگاه
                              </a>
                            </span>
                          );
                          return;
                        }
                        toast.error(readableMessage)
                        return
                    }
                    if (res.user.name) {
                        if (isShopOnlyAccount(res.user) && !(res?.user.roles || []).some((e: any) => e.name === "ادمین")) {
                          toast.error("این حساب مربوط به فروشگاه است. از مسیر /admin وارد شوید.");
                          return;
                        }

                          localStorage.setItem('token', res.token);
                        localStorage.setItem('user', JSON.stringify(res.user));
                        
          let admin = (res?.user.roles || []).some((e) => e.name === "ادمین") || isSenfAdminUser(res?.user);

          if (admin) {
            router.push(SENF_APP_HOME);
          } else {
            router.push(SENF_STAFF_HOME);
          }

                    }
                  
                })
            }
        }
    }

            return (
                <Box>
                    <Box sx={{ direction: "rtl" }}>
                        <Box sx={{ width: "100%" }}>
                            <Typography sx={{ mb: 1, fontSize: 13, color: "var(--senf-muted, #5b6b80)" }}>شماره موبایل</Typography>
                            <PhoneNumberInput defaultValue={""} onChange={onChangePhone}
                                name="phoneNumber" />
                        </Box>

                        <Box mb={2} sx={{ width: "100%", marginTop: "16px" }}>
                            <Typography sx={{ mb: 1, fontSize: 13, color: "var(--senf-muted, #5b6b80)" }}>کلمه عبور</Typography>
                            <TextField
                                fullWidth
                                name="password"
                                placeholder="کلمه عبور"
                                variant="outlined"
                                type="password"
                                onChange={handleChangetext}
                                inputProps={{ maxLength: 15, minLength: 6 }}
                                required
                            />
                        </Box>
                    </Box>

                    <Box mt={2}>
                        <Button onClick={() => send()} sx={{ borderRadius: "14px", bgcolor: phon ? "var(--senf-btn)" : "var(--senf-muted)", color: "var(--senf-btn-text)", width: "100%", height: "56px", fontWeight: "700" }}
                            variant="contained" >
                            ورود
                        </Button>
                    </Box>

                    <ToastContainer autoClose={3000} style={{ marginBottom: '56px', borderRadius: "15px" }} position={"bottom-right"} />
                </Box>
            )
        }
