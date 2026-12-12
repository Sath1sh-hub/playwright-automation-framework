export interface NewEmployee {
  firstName: string;
  lastName: string;
  /** At most 10 characters in OrangeHRM. */
  employeeId: string;
}

export interface Employee extends NewEmployee {
  empNumber: number;
  middleName: string;
}
