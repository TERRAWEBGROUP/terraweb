import React, { useEffect } from "react";

import Cookies from "js-cookie";
import { useLocation, useNavigate } from "react-router-dom";

import "./sidebarmenu.css";

const ROLE_LABELS = {
  twAdmin: "Terraweb admin",
  admin: "Company admin",
  clerk: "Clerk",
  user: "Farmer",
};

function SidebarLink({ item, active, onOpen }) {
  return (
    <button
      type="button"
      className={"tw-side-link" + (active ? " is-active" : "")}
      onClick={() => onOpen(item.to)}
    >
      <i className={"fas " + item.icon} aria-hidden="true"></i>
      <span>{item.label}</span>
      {item.badge ? <span className="tw-side-badge">{item.badge}</span> : null}
    </button>
  );
}

export default function DashboardSidebar({ role }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const onPortal = pathname.startsWith("/modules");

  // Shift the dashboard content to the right of the fixed sidebar. The class
  // lives on <body> so page sections and the footer move together without
  // changing every route wrapper.
  useEffect(() => {
    if (onPortal) {
      document.body.classList.remove("tw-has-sidebar");
    } else {
      document.body.classList.add("tw-has-sidebar");
    }
    return () => document.body.classList.remove("tw-has-sidebar");
  }, [onPortal]);

  const onLogout = () => {
    Object.keys(Cookies.get()).forEach((cookieName) => {
      Cookies.remove(cookieName, {});
    });
    window.location.pathname = "/";
  };

  const isActive = (to) => {
    if (to === "/records") {
      return (
        pathname === "/records" ||
        pathname === "/dailyrecords" ||
        pathname.startsWith("/records/newrecord")
      );
    }
    if (to === "/home") {
      return pathname === "/home" || pathname === "/";
    }
    return pathname === to || pathname.startsWith(to + "/");
  };

  const open = (to) => {
    navigate(to);
  };

  const overview = [
    { to: "/home", label: "Home", icon: "fa-home" },
    { to: "/records", label: "Records", icon: "fa-clipboard" },
    { to: "/records/summary", label: "Summary", icon: "fa-chart-line" },
  ];

  const administration = [];
  if (role === "twAdmin") {
    administration.push(
      { to: "/companies", label: "Companies", icon: "fa-building" },
      { to: "/users", label: "Users", icon: "fa-users" }
    );
  } else if (role === "admin" || role === "clerk") {
    administration.push({ to: "/users", label: "Users", icon: "fa-users" });
  }

  const account = [
    { to: "/profile", label: "My profile", icon: "fa-user-circle" },
    { to: "/contactus", label: "Contact us", icon: "fa-envelope" },
  ];

  if (onPortal) return null;

  return (
    <aside className="tw-sidebar" aria-label="Dashboard navigation">
      <div className="tw-side-brand">
        <span className="tw-side-brand-mark">tw</span>
        <div className="tw-side-brand-text">
          <strong>Terraweb</strong>
          <small>{ROLE_LABELS[role] || "Dashboard"}</small>
        </div>
      </div>

      <div className="tw-side-group">
        <span className="tw-side-label">Overview</span>
        {overview.map((item) => (
          <SidebarLink
            key={item.to}
            item={item}
            active={isActive(item.to)}
            onOpen={open}
          />
        ))}
      </div>

      <div className="tw-side-group">
        <span className="tw-side-label">Operations</span>
        <SidebarLink
          item={{
            to: "/modules",
            label: "Operations",
            icon: "fa-layer-group",
          }}
          active={isActive("/modules")}
          onOpen={open}
        />
      </div>

      {administration.length ? (
        <div className="tw-side-group">
          <span className="tw-side-label">
            {role === "twAdmin" ? "Terraweb" : "Administration"}
          </span>
          {administration.map((item) => (
            <SidebarLink
              key={item.to}
              item={item}
              active={isActive(item.to)}
              onOpen={open}
            />
          ))}
        </div>
      ) : null}

      <div className="tw-side-group">
        <span className="tw-side-label">Account</span>
        {account.map((item) => (
          <SidebarLink
            key={item.to}
            item={item}
            active={isActive(item.to)}
            onOpen={open}
          />
        ))}
      </div>

      <div className="tw-side-foot">
        <button type="button" className="tw-side-link tw-side-logout" onClick={onLogout}>
          <i className="fas fa-sign-out-alt" aria-hidden="true"></i>
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
