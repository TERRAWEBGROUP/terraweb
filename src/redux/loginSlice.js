import { createSlice } from "@reduxjs/toolkit";
import Cookies from "js-cookie";

const initialState = {
  route: "",
  isSignedIn: false,

  user: {
    sessioniduser: "",
    sessionidadmin: "",
    category: "",
    route_id: "",
    is_company_admin: false,
  },
};

export const loginSlice = createSlice({
  name: "login",
  initialState,
  reducers: {
    routeChange: (state, action) => {
      state.route = action.payload;
      //   window.location.pathname = action.payload;
    },
    loadUser: (state, action) => {
      state.user.sessioniduser = action.payload.sessioniduser;
      state.user.sessionidadmin = action.payload.sessionidadmin;
      state.user.category = action.payload.category;
      state.user.route_id = action.payload.route_id || "";
      state.user.is_company_admin = action.payload.is_company_admin === true;

      // state.user.tokken = action.payload[1];

      //set cookie
      var inHalfADay = 0.5;

      var sessioniduser = state.user.sessioniduser;
      var sessionidadmin = state.user.sessionidadmin;
      var category = state.user.category;
      var routeId = state.user.route_id;
      var isCompanyAdmin = state.user.is_company_admin;

      // var tokkenid = state.user.tokken;
      Cookies.set("sessioniduser", sessioniduser, {
        expires: inHalfADay,
      });
      Cookies.set("sessionidadmin", sessionidadmin, {
        expires: inHalfADay,
      });
      Cookies.set("sessiontype", category, {
        expires: inHalfADay,
      });
      Cookies.set("iscompanyadmin", String(isCompanyAdmin === true), {
        expires: inHalfADay,
      });
      if (routeId) {
        Cookies.set("route_id", String(routeId), {
          expires: inHalfADay,
        });
      } else {
        Cookies.remove("route_id");
      }

      // Cookies.set("tokken", tokkenid, {
      //   expires: inHalfADay,
      // });
    },
  },
});

// Action creators are generated for each case reducer function
export const { routeChange, loadUser } = loginSlice.actions;

export default loginSlice.reducer;
